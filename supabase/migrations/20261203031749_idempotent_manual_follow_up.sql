-- The receipt survives deletion of an individual visit. It contains no clinical text.
create table public.manual_follow_up_receipts (
  request_id uuid primary key,
  patient_id uuid not null references public.patients(id) on delete cascade,
  visit_id uuid references public.follow_up_visits(id) on delete set null,
  initial_digest bytea not null
);
create index manual_follow_up_receipts_patient_idx on public.manual_follow_up_receipts(patient_id);
create index manual_follow_up_receipts_visit_idx on public.manual_follow_up_receipts(visit_id);
alter table public.manual_follow_up_receipts enable row level security;
revoke all on public.manual_follow_up_receipts from public, anon, authenticated;

create function public.create_manual_follow_up_visit(
  target_patient_id uuid, expected_owner_id uuid, draft_id uuid, entry jsonb
) returns public.follow_up_visits language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  receipt public.manual_follow_up_receipts;
  saved public.follow_up_visits;
  digest bytea;
begin
  if owner_id is null or expected_owner_id is distinct from owner_id then
    raise exception 'Owner mismatch' using errcode = '42501';
  end if;
  perform 1 from public.patients where id = target_patient_id and user_id = owner_id for update;
  if not found then raise exception 'Patient unavailable' using errcode = '42501'; end if;
  if draft_id is null or jsonb_typeof(entry) is distinct from 'object' then
    raise exception 'Expected a manual visit draft' using errcode = '22023';
  end if;
  if entry - array['visited_on','date_basis','examination','location','doctor','conclusion','next_plan','next_visit_on'] <> '{}'::jsonb
    or exists (select 1 from jsonb_each(entry) f where jsonb_typeof(f.value) not in ('string','null'))
    or coalesce(entry->>'visited_on','') !~ '^\d{4}-\d{2}-\d{2}$'
    or (entry->>'next_visit_on' is not null and entry->>'next_visit_on' !~ '^\d{4}-\d{2}-\d{2}$') then
    raise exception 'Invalid manual visit fields' using errcode = '22023';
  end if;
  digest := sha256(convert_to(entry::text, 'UTF8'));
  select * into receipt from public.manual_follow_up_receipts where request_id = draft_id;
  if found then
    if receipt.patient_id <> target_patient_id then
      raise exception 'Draft unavailable for this patient' using errcode = '42501';
    end if;
    select * into saved from public.follow_up_visits
      where id = receipt.visit_id and patient_id = target_patient_id and user_id = owner_id;
    if not found then raise exception 'Saved visit no longer available' using errcode = 'MV002'; end if;
    if receipt.initial_digest <> digest then
      raise exception 'Original draft already saved; review changes as an edit' using errcode = 'MV001';
    end if;
    return saved;
  end if;

  insert into public.follow_up_visits(id, patient_id, user_id, visited_on, date_basis,
    examination, location, doctor, conclusion, next_plan, next_visit_on)
  values (draft_id, target_patient_id, owner_id, (entry->>'visited_on')::date, coalesce(entry->>'date_basis','visit'),
    entry->>'examination', entry->>'location', entry->>'doctor', entry->>'conclusion',
    entry->>'next_plan', (entry->>'next_visit_on')::date) returning * into saved;
  insert into public.manual_follow_up_receipts(request_id, patient_id, visit_id, initial_digest)
    values (draft_id, target_patient_id, saved.id, digest);
  return saved;
end
$$;
revoke all on function public.create_manual_follow_up_visit(uuid,uuid,uuid,jsonb) from public, anon;
grant execute on function public.create_manual_follow_up_visit(uuid,uuid,uuid,jsonb) to authenticated;
