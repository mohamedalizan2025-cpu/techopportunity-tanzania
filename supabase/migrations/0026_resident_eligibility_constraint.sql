alter table public.opportunities drop constraint if exists m31_eligibility_valid;
alter table public.opportunities add constraint m31_eligibility_valid check (
  eligibility::text in ('unknown', 'tanzanians_eligible', 'tanzania_residents_eligible', 'tanzanians_not_eligible')
);
-- Existing evidence constraints and published-only RLS remain in force.
