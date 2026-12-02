begin;
set local lock_timeout = '5s';
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.opportunities'::regclass
      and conname = 'm31_eligibility_valid' and contype = 'c'
  ) then
    raise exception 'Expected eligibility constraint is missing; inspect target first';
  end if;
end $$;
alter table public.opportunities drop constraint m31_eligibility_valid;
alter table public.opportunities add constraint m31_eligibility_valid check (
  eligibility::text in ('unknown', 'tanzanians_eligible', 'tanzania_residents_eligible', 'tanzanians_not_eligible')
);
-- Existing evidence constraints and published-only RLS remain in force.
commit;
