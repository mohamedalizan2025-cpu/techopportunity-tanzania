-- Historical installations use an enum; the live production column is text.
-- Commit this extension before 0026 on enum installations. Do not change a
-- text installation's column type or recreate historical schema objects.
do $$
declare
  column_type text;
begin
  select udt_name into column_type from information_schema.columns
  where table_schema = 'public' and table_name = 'opportunities'
    and column_name = 'eligibility';
  if column_type = 'eligibility_status' then
    alter type public.eligibility_status add value if not exists 'tanzania_residents_eligible';
  elsif column_type is distinct from 'text' then
    raise exception 'Unexpected opportunities.eligibility type: %', column_type;
  end if;
end $$;
