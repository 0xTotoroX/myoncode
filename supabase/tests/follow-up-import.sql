-- [INPUT]: 隔离迁移库与合成账号；不访问真实病历。
-- [OUTPUT]: 导入原子性、来源约束、内容去重、重试/编辑/删除及跨账号权限证据。
-- [POS]: scripts/check-clinical-workflows.sh 的数据库行为验收。
-- [PROTOCOL]: 变更时同步 tests/AGENTS.md。
begin;
insert into auth.users(id) values ('f0000000-0000-4000-8000-000000000001'), ('f0000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = 'f0000000-0000-4000-8000-000000000001';
select public.persist_patient_record(auth.uid(), '{"basicInfo":{"name":"Synthetic import"},"treatmentLines":[]}', 'f0000000-0000-4000-8000-000000000011');
do $$
declare
  patient uuid := 'f0000000-0000-4000-8000-000000000011';
  entry jsonb := '{"id":"f0000000-0000-4000-8000-000000000021","visited_on":"2026-09-01","examination":"CT","conclusion":"1.2mm，未增大","sources":[{"name":"synthetic.xlsx","section":"影像"}]}';
  duplicate jsonb; result jsonb; before_count integer; previous_row tid;
begin
  result := public.import_follow_up_visits(patient, auth.uid(), jsonb_build_array(entry));
  if result#>>'{0,status}' <> 'inserted' then raise exception 'First import failed'; end if;
  result := public.import_follow_up_visits(patient, auth.uid(), jsonb_build_array(entry));
  if result#>>'{0,status}' <> 'replayed' then raise exception 'Replay failed'; end if;
  duplicate := jsonb_set(jsonb_set(entry, '{id}', '"f0000000-0000-4000-8000-000000000022"'), '{sources}', '[{"name":"synthetic.md","section":"2026-09-01"}]');
  result := public.import_follow_up_visits(patient, auth.uid(), jsonb_build_array(duplicate));
  if result#>>'{0,status}' <> 'duplicate' or (select count(*) from public.follow_up_visits where patient_id=patient) <> 1
    or (select jsonb_array_length(sources) from public.follow_up_visits where patient_id=patient) <> 2 then raise exception 'Source merge duplicated clinical facts'; end if;
  -- A new request for a source already attached still gets a receipt, without rewriting the visit.
  select ctid into previous_row from public.follow_up_visits where id=(entry->>'id')::uuid;
  result := public.import_follow_up_visits(patient, auth.uid(), jsonb_build_array(
    jsonb_set(entry, '{id}', '"f0000000-0000-4000-8000-000000000027"')));
  if result#>>'{0,status}' <> 'duplicate'
    or (select ctid from public.follow_up_visits where id=(entry->>'id')::uuid) is distinct from previous_row
    or not exists(select 1 from public.follow_up_import_receipts where input_id='f0000000-0000-4000-8000-000000000027')
    then raise exception 'Repeated source rewrote the visit or lost its new receipt'; end if;
  -- A decimal point and a different examination remain separate clinical facts.
  perform public.import_follow_up_visits(patient, auth.uid(), jsonb_build_array(jsonb_set(jsonb_set(entry, '{id}', '"f0000000-0000-4000-8000-000000000023"'), '{conclusion}', '"12mm，未增大"')));
  perform public.import_follow_up_visits(patient, auth.uid(), jsonb_build_array(jsonb_set(jsonb_set(entry, '{id}', '"f0000000-0000-4000-8000-000000000024"'), '{examination}', '"MRI"')));
  if (select count(*) from public.follow_up_visits where patient_id=patient) <> 3 then raise exception 'Unequal findings collapsed'; end if;
  update public.follow_up_visits set conclusion='Edited after import' where id=(entry->>'id')::uuid;
  result := public.import_follow_up_visits(patient, auth.uid(), jsonb_build_array(duplicate));
  if result#>>'{0,status}' <> 'replayed' or (select conclusion from public.follow_up_visits where id=(entry->>'id')::uuid) <> 'Edited after import' then raise exception 'Late retry overwrote edit'; end if;
  begin
    perform public.import_follow_up_visits(patient, auth.uid(), jsonb_build_array(jsonb_set(entry, '{sources}', '[{"name":"changed.md","section":""}]')));
    raise exception 'Changed request accepted';
  exception when invalid_parameter_value then null; end;
  select count(*) into before_count from public.follow_up_visits;
  begin
    perform public.import_follow_up_visits(patient, auth.uid(), jsonb_build_array(
      jsonb_set(jsonb_set(entry, '{id}', '"f0000000-0000-4000-8000-000000000025"'), '{examination}', '"Ultrasound"'),
      jsonb_set(jsonb_set(entry, '{id}', '"f0000000-0000-4000-8000-000000000026"'), '{visited_on}', '"2026-02-30"')));
    raise exception 'Invalid date accepted';
  exception when datetime_field_overflow then null; end;
  if (select count(*) from public.follow_up_visits) <> before_count
    or exists(select 1 from public.follow_up_import_receipts where input_id='f0000000-0000-4000-8000-000000000025') then raise exception 'Failed import left partial records'; end if;
  begin
    perform public.import_follow_up_visits(patient, auth.uid(), jsonb_build_array(entry || '{"file_bytes":"original file"}'));
    raise exception 'Original file payload accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.import_follow_up_visits(patient, auth.uid(), jsonb_build_array(jsonb_set(entry, '{sources}', '[{"name":"/private/path/file.pdf","section":""}]')));
    raise exception 'Source path accepted';
  exception when invalid_parameter_value then null; end;
  begin
    update public.follow_up_visits set sources='[{"name":"original.pdf","section":"","raw":"file bytes"}]' where patient_id=patient;
    raise exception 'Direct source payload accepted';
  exception when check_violation then null; end;
  delete from public.follow_up_visits where id=(entry->>'id')::uuid;
  begin
    perform public.import_follow_up_visits(patient, auth.uid(), jsonb_build_array(entry));
    raise exception 'Late retry resurrected deleted visit';
  exception when invalid_parameter_value then null; end;
end $$;
set local request.jwt.claim.sub = 'f0000000-0000-4000-8000-000000000002';
do $$ begin
  if exists(select 1 from public.follow_up_import_receipts) then raise exception 'Cross-owner receipt leaked'; end if;
  begin
    perform public.import_follow_up_visits('f0000000-0000-4000-8000-000000000011', auth.uid(), '[]');
    raise exception 'Cross-owner import accepted';
  exception when insufficient_privilege then null; end;
  begin
    perform public.import_follow_up_visits('f0000000-0000-4000-8000-000000000011', 'f0000000-0000-4000-8000-000000000001', '[]');
    raise exception 'Changed account import accepted';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
select 'Follow-up import checks passed' as result;
