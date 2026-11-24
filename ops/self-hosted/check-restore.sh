#!/usr/bin/env bash
# [INPUT]: 备份 archive、PostgreSQL 容器和 pg_restore；RESTORE_DB_CONTAINER/USER 可选择隔离目标。
# [OUTPUT]: 一次性测试库的 auth/public/storage 恢复、七类计数、可选备份时计数比对与清理。
# [POS]: 自托管恢复验证脚本；只删除本次成功创建的测试库，不能当作生产回滚命令。
# [PROTOCOL]: 依赖、导出或职责变化时更新此头部；仅在模块描述受影响时检查所属模块的 AGENTS.md，已加载且未变化的内容不重读。
# Restore one archive into a disposable database, validate counts, then remove only that test database.
set -euo pipefail
archive_path="${1:?Usage: check-restore.sh /var/backups/firefly/<timestamp>/database.dump}"
restore_container="${RESTORE_DB_CONTAINER:-firefly-db}"
restore_user="${RESTORE_DB_USER:-supabase_admin}"
test_db="firefly_restore_check_$(date -u +%Y%m%d%H%M%S)_$$"
cleanup() { docker exec "$restore_container" dropdb -U "$restore_user" --if-exists "$test_db" >/dev/null; }
docker exec "$restore_container" createdb -U "$restore_user" -T template0 "$test_db"
# Never remove a database unless this invocation successfully created it.
trap cleanup EXIT
docker exec "$restore_container" psql -U "$restore_user" -d "$test_db" -v ON_ERROR_STOP=1 -c 'CREATE SCHEMA IF NOT EXISTS public; CREATE SCHEMA auth; CREATE SCHEMA storage; CREATE SCHEMA extensions; CREATE EXTENSION pgcrypto WITH SCHEMA extensions; CREATE EXTENSION "uuid-ossp" WITH SCHEMA extensions;'
for section in pre-data data post-data; do
  flags=(--section="$section" --schema=auth --schema=public --schema=storage)
  if [ "$section" = data ]; then flags+=(--disable-triggers); fi
  docker exec -i "$restore_container" pg_restore -U "$restore_user" -d "$test_db" --exit-on-error --no-owner "${flags[@]}" < "$archive_path"
done
restore_counts=$(docker exec "$restore_container" psql -X -U "$restore_user" -d "$test_db" -At -v ON_ERROR_STOP=1 -c "SELECT json_build_object('users',(SELECT count(*) FROM auth.users),'patients',(SELECT count(*) FROM public.patients),'treatment_lines',(SELECT count(*) FROM public.treatment_lines),'lab_results',(SELECT count(*) FROM public.lab_results),'lab_report_batches',(SELECT count(*) FROM public.lab_report_batches),'side_effects',(SELECT count(*) FROM public.side_effects),'follow_up_visits',(SELECT count(*) FROM public.follow_up_visits));")
printf '%s\n' "$restore_counts"
if [ -n "${RESTORE_EXPECTED_COUNTS:-}" ]; then
  counts_match=$(docker exec -i "$restore_container" psql -X -U "$restore_user" -d "$test_db" -At -v ON_ERROR_STOP=1 \
    -v "observed_counts=$restore_counts" -v "expected_counts=$RESTORE_EXPECTED_COUNTS" <<'SQL'
SELECT :'observed_counts'::jsonb = :'expected_counts'::jsonb;
SQL
  )
  if [ "$counts_match" != t ]; then
    printf 'Restored row counts differ from the supplied backup-time counts.\n' >&2
    exit 1
  fi
fi
printf 'Auth/public/storage archive restored successfully in disposable database.\n'
