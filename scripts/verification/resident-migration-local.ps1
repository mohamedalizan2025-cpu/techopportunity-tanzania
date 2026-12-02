# Synthetic PostgreSQL test only. Never accepts a hosted database URL.
param([string]$Container = 'tto-resident-migration-check')
$ErrorActionPreference = 'Stop'
if ($Container -ne 'tto-resident-migration-check') { throw 'Unexpected test container' }
function Invoke-TestSql([string]$Sql, [string]$Database = 'postgres', [switch]$ExpectFailure) {
  $previousPreference = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $result = $Sql | docker exec -i $Container psql -X -v ON_ERROR_STOP=1 -U postgres -d $Database -At 2>&1
    $code = $LASTEXITCODE
  } finally { $ErrorActionPreference = $previousPreference }
  if ($ExpectFailure) {
    if ($code -eq 0) { throw 'Expected SQL rejection did not happen' }
    return
  }
  if ($code -ne 0) { throw ($result -join "`n") }
  return ($result -join "`n").Trim()
}
$migrationDirectory = Join-Path $PSScriptRoot '../../supabase/migrations'
$enumMigration = Get-Content (Join-Path $migrationDirectory '0025_resident_eligibility_enum.sql') -Raw
$checkMigration = Get-Content (Join-Path $migrationDirectory '0026_resident_eligibility_constraint.sql') -Raw
foreach ($kind in @('text', 'enum')) {
  $database = "resident_test_${kind}_$([DateTime]::UtcNow.ToString('yyyyMMddHHmmssfff'))"
  Invoke-TestSql "create database $database;" | Out-Null
  $columnType = 'text'
  if ($kind -eq 'enum') {
    Invoke-TestSql "create type public.eligibility_status as enum ('unknown', 'tanzanians_eligible', 'tanzanians_not_eligible');" $database | Out-Null
    $columnType = 'public.eligibility_status'
  }
  Invoke-TestSql @"
create table public.opportunities (
  id integer primary key, eligibility $columnType not null,
  eligibility_evidence text,
  constraint m31_eligibility_valid check (eligibility::text in ('unknown','tanzanians_eligible','tanzanians_not_eligible')),
  constraint m31_eligibility_evidence_consistent check (
    (eligibility::text='unknown' and eligibility_evidence is null) or
    (eligibility::text<>'unknown' and length(trim(eligibility_evidence)) between 1 and 1000))
);
alter table public.opportunities enable row level security;
insert into public.opportunities values (1,'unknown',null),(2,'tanzanians_eligible','Synthetic citizenship evidence');
"@ $database | Out-Null
  $before = Invoke-TestSql "select md5(string_agg(row_to_json(o)::text,',' order by id)) from public.opportunities o;" $database
  Invoke-TestSql $enumMigration $database | Out-Null
  Invoke-TestSql $checkMigration $database | Out-Null
  $after = Invoke-TestSql "select md5(string_agg(row_to_json(o)::text,',' order by id)) from public.opportunities o;" $database
  if ($before -ne $after) { throw 'Existing rows changed' }
  if ((Invoke-TestSql "select relrowsecurity from pg_class where oid='public.opportunities'::regclass;" $database) -ne 't') { throw 'RLS changed' }
  Invoke-TestSql "insert into public.opportunities values (3,'tanzania_residents_eligible','Synthetic explicit resident evidence');" $database | Out-Null
  Invoke-TestSql "insert into public.opportunities values (4,'invented',null);" $database -ExpectFailure
  Invoke-TestSql "insert into public.opportunities values (5,'tanzania_residents_eligible','');" $database -ExpectFailure
  # Force validation failure; the original check must survive transaction rollback.
  Invoke-TestSql "alter table public.opportunities drop constraint m31_eligibility_valid; alter table public.opportunities add constraint m31_eligibility_valid check (true);" $database | Out-Null
  if ($kind -eq 'text') {
    Invoke-TestSql "insert into public.opportunities values (6,'invented','Synthetic invalid row');" $database | Out-Null
    Invoke-TestSql $checkMigration $database -ExpectFailure
    if ((Invoke-TestSql "select pg_get_constraintdef(oid) from pg_constraint where conrelid='public.opportunities'::regclass and conname='m31_eligibility_valid';" $database) -ne 'CHECK (true)') { throw 'Failed migration did not roll back' }
  }
  Write-Output "PASS $kind schema: rows preserved, RLS preserved, resident accepted, invalid data rejected"
}
Write-Output 'PASS atomic rollback on constraint validation failure'
