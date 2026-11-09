-- [INPUT]: patients/follow_up_visits/auth.uid；用户明确确认的随访数组。
-- [OUTPUT]: 随访项目/短来源标记；所有者限定、精确去重、原子且可重放的导入 RPC。
-- [POS]: 原件/链接/页面图片不入库；回执只存摘要与记录关联。
-- [PROTOCOL]: 更新后同步 migrations/AGENTS.md 和随访行为测试。
create function public.valid_follow_up_sources(labels jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare source jsonb;
begin
  if jsonb_typeof(labels) is distinct from 'array' then return false; end if;
  if jsonb_array_length(labels) > 40 then return false; end if;
  for source in select value from jsonb_array_elements(labels) loop
    if jsonb_typeof(source) is distinct from 'object' then return false; end if;
    if source - array['name','section'] <> '{}'::jsonb
      or jsonb_typeof(source->'name') is distinct from 'string' or jsonb_typeof(source->'section') is distinct from 'string'
      or char_length(btrim(source->>'name')) not between 1 and 240 or char_length(source->>'section') > 240
      or source->>'name' ~ '[\\/]' or source->>'name' ~ '^[A-Za-z]+:'
      or source->>'section' ~ '(^[\\/]|[A-Za-z]+://)' then return false;
    end if;
  end loop;
  return true;
end $$;
revoke all on function public.valid_follow_up_sources(jsonb) from public, anon;
grant execute on function public.valid_follow_up_sources(jsonb) to authenticated;

alter table public.follow_up_visits
  add column examination text,
  add column date_basis text not null default 'visit' check (date_basis in ('examination','sample','report','visit')),
  add column sources jsonb not null default '[]'::jsonb,
  add constraint follow_up_examination_length check (char_length(coalesce(examination, '')) <= 240),
  add constraint follow_up_sources_labels check (public.valid_follow_up_sources(sources));

create table public.follow_up_import_receipts (
  input_id uuid primary key,
  patient_id uuid not null references public.patients(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  visit_id uuid references public.follow_up_visits(id) on delete set null,
  content_digest text not null,
  created_at timestamptz not null default now()
);
create index follow_up_import_receipts_patient_idx on public.follow_up_import_receipts(patient_id);
create index follow_up_import_receipts_visit_idx on public.follow_up_import_receipts(visit_id);
alter table public.follow_up_import_receipts enable row level security;
create policy follow_up_import_receipts_select_own on public.follow_up_import_receipts
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.follow_up_import_receipts from anon, authenticated;
grant select on public.follow_up_import_receipts to authenticated;

create function public.follow_up_content_digest(
  visit_date date, examination text, conclusion text, location text, doctor text, next_plan text, next_date date, date_basis text
) returns text language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(
    array_to_string(array(
      select btrim(lower(regexp_replace(normalize(coalesce(value, ''), NFKC), '[[:space:]]+', ' ', 'g')))
      from unnest(array[visit_date::text, examination, conclusion, location, doctor, next_plan, next_date::text, date_basis]) value
    ), chr(31)), 'UTF8')), 'hex')
$$;
revoke all on function public.follow_up_content_digest(date,text,text,text,text,text,date,text) from public, anon;
grant execute on function public.follow_up_content_digest(date,text,text,text,text,text,date,text) to authenticated;

create function public.import_follow_up_visits(target_patient_id uuid, expected_owner_id uuid, entries jsonb)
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
    item_digest := public.follow_up_content_digest(visit_date,item->>'examination',item->>'conclusion',item->>'location',item->>'doctor',item->>'next_plan',next_date,coalesce(item->>'date_basis','visit'));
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
    select * into matched from public.follow_up_visits v where v.patient_id = target_patient_id and v.user_id = owner_id
      and public.follow_up_content_digest(v.visited_on,v.examination,v.conclusion,v.location,v.doctor,v.next_plan,v.next_visit_on,v.date_basis) = item_digest
      order by v.created_at, v.id limit 1 for update;
    if found then
      update public.follow_up_visits set sources = (
        select coalesce(jsonb_agg(value order by value::text), '[]'::jsonb)
        from (select distinct value from jsonb_array_elements(matched.sources || item_sources)) combined
      ) where id = matched.id;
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
revoke all on function public.import_follow_up_visits(uuid,uuid,jsonb) from public, anon;
grant execute on function public.import_follow_up_visits(uuid,uuid,jsonb) to authenticated;
