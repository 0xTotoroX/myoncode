-- Retain the import contract and grants. Use the existing patient/date index before hashing findings.
create or replace function public.import_follow_up_visits(target_patient_id uuid, expected_owner_id uuid, entries jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  item jsonb;
  item_id uuid;
  visit_date date;
  next_date date;
  item_digest text;
  request_digest text;
  item_sources jsonb;
  merged_sources jsonb;
  matched public.follow_up_visits;
  receipt public.follow_up_import_receipts;
  result jsonb := '[]'::jsonb;
  outcome text;
begin
  if owner_id is null or expected_owner_id is distinct from owner_id then
    raise exception 'Owner mismatch' using errcode = '42501';
  end if;
  -- Serialize imports for one patient, including duplicate checks.
  perform 1 from public.patients where id = target_patient_id and user_id = owner_id for update;
  if not found then raise exception 'Patient unavailable' using errcode = '42501'; end if;
  if jsonb_typeof(entries) is distinct from 'array' then
    raise exception 'Expected reviewed visits array' using errcode = '22023';
  end if;
  if jsonb_array_length(entries) not between 1 and 200 then
    raise exception 'Expected 1 to 200 reviewed visits' using errcode = '22023';
  end if;
  for item in select value from jsonb_array_elements(entries) loop
    if jsonb_typeof(item) is distinct from 'object' then raise exception 'Invalid reviewed visit' using errcode = '22023'; end if;
    if item - array['id','visited_on','date_basis','examination','conclusion','location','doctor','next_plan','next_visit_on','sources'] <> '{}'::jsonb
      or exists (select 1 from jsonb_each(item - 'sources') field where jsonb_typeof(field.value) not in ('string','null'))
      or coalesce(item->>'date_basis','visit') not in ('examination','sample','report','visit')
      or coalesce(item->>'visited_on','') !~ '^\d{4}-\d{2}-\d{2}$'
      or (coalesce(item->>'next_visit_on','') <> '' and item->>'next_visit_on' !~ '^\d{4}-\d{2}-\d{2}$')
      or coalesce(item->>'id','') = ''
      or (coalesce(btrim(item->>'examination'),'') = '' and coalesce(btrim(item->>'conclusion'),'') = '') then
      raise exception 'Invalid reviewed visit' using errcode = '22023';
    end if;
    item_id := (item->>'id')::uuid;
    visit_date := (item->>'visited_on')::date;
    next_date := nullif(item->>'next_visit_on','')::date;
    if next_date < visit_date then raise exception 'Invalid next visit date' using errcode = '22023'; end if;
    if char_length(coalesce(item->>'examination','')) > 240
      or char_length(coalesce(item->>'conclusion','')) > 2000 or char_length(coalesce(item->>'next_plan','')) > 2000
      or char_length(coalesce(item->>'location','')) > 120 or char_length(coalesce(item->>'doctor','')) > 120 then
      raise exception 'Visit text exceeds limit' using errcode = '22023';
    end if;
    item_sources := coalesce(item->'sources','[]'::jsonb);
    if not public.valid_follow_up_sources(item_sources) then
      raise exception 'Invalid sources' using errcode = '22023';
    end if;
    if jsonb_array_length(item_sources) = 0 then raise exception 'A source label is required' using errcode = '22023'; end if;
    request_digest := encode(sha256(convert_to((item - 'id')::text, 'UTF8')), 'hex');
    select * into receipt from public.follow_up_import_receipts where input_id = item_id;
    if found then
      if receipt.user_id <> owner_id or receipt.patient_id <> target_patient_id or receipt.content_digest <> request_digest then
        raise exception 'Import request changed; review again' using errcode = '22023';
      end if;
      if receipt.visit_id is null then raise exception 'Previously imported visit was deleted' using errcode = '22023'; end if;
      result := result || jsonb_build_array(jsonb_build_object('input_id',item_id,'id',receipt.visit_id,'status','replayed'));
      continue;
    end if;
    item_digest := public.follow_up_content_digest(visit_date,item->>'examination',item->>'conclusion',item->>'location',item->>'doctor',item->>'next_plan',next_date,coalesce(item->>'date_basis','visit'));
    select * into matched from public.follow_up_visits v where v.patient_id = target_patient_id and v.user_id = owner_id
      and v.visited_on = visit_date
      and public.follow_up_content_digest(v.visited_on,v.examination,v.conclusion,v.location,v.doctor,v.next_plan,v.next_visit_on,v.date_basis) = item_digest
      order by v.created_at, v.id limit 1 for update;
    if found then
      select jsonb_agg(value order by value::text) into merged_sources
      from (select distinct value from jsonb_array_elements(matched.sources || item_sources)) combined;
      if merged_sources is distinct from matched.sources then
        update public.follow_up_visits set sources = merged_sources where id = matched.id;
      end if;
      outcome := 'duplicate';
    else
      insert into public.follow_up_visits(id,patient_id,user_id,visited_on,examination,conclusion,location,doctor,next_plan,next_visit_on,sources,date_basis)
      values(item_id,target_patient_id,owner_id,visit_date,nullif(btrim(item->>'examination'),''),
        nullif(btrim(item->>'conclusion'),''),nullif(btrim(item->>'location'),''),nullif(btrim(item->>'doctor'),''),
        nullif(btrim(item->>'next_plan'),''),next_date,item_sources,coalesce(item->>'date_basis','visit')) returning * into matched;
      outcome := 'inserted';
    end if;
    insert into public.follow_up_import_receipts(input_id,patient_id,user_id,visit_id,content_digest)
      values(item_id,target_patient_id,owner_id,matched.id,request_digest);
    result := result || jsonb_build_array(jsonb_build_object('input_id',item_id,'id',matched.id,'status',outcome));
  end loop;
  return result;
end
$$;
