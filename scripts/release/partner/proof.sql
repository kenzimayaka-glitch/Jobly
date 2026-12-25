begin read only;
do $$
begin
  if (select count(*) from public."User" u join auth.users a on a.id=u."authUserId" and a.email=u.email
        where a.email_confirmed_at is not null and exists(
           select 1 from public.ci_sessions c join auth.sessions s on s.id=c.sid and c.subject=s.user_id
           where c.subject=a.id))<>2
    or (select count(*) from public."Partner")<>2
    or not exists(select from public."Partner" where "referralCode"='ONE_CI' and "payoutProvider"='MTN_MOMO'
        and "payoutPhone"='000000009' and "kycStatus"='PENDING')
    or not exists(select from public."Partner" where "referralCode"='TWO_CI' and "payoutProvider"='MTN_MOMO'
        and "payoutPhone"='000000002' and "kycStatus"='VERIFIED')
    or (select count(*) from public."PartnerKyc")<>1
    or not exists(select from public."PartnerKyc" where status='SUBMITTED')
    or exists(select from public."PartnerAgreement")
    or (select count(*) from public."Commission")<>519
    or (select sum(amount) from public."Commission" where event='FIXTURE_A')<>133903
    or (select sum(amount) from public."Commission" where event='FIXTURE_B')<>123498
    or has_table_privilege('ci_api','public."Commission"','INSERT,UPDATE,DELETE')
  then raise exception 'Partner isolation, write bounds or ledger verification failed'; end if;
end $$;
commit;
select 'Confirmed two authenticated owners, one payout contact edit, no KYC or ledger mutation' as result;
