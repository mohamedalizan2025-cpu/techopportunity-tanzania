-- Commit the enum extension before the following constraint migration uses it.
alter type public.eligibility_status add value if not exists 'tanzania_residents_eligible';
