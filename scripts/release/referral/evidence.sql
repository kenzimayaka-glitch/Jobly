-- Independent readback. Failure messages contain no identifiers or OTPs.
begin read only;
do $$
begin
  if (select count(*) from public."Partner") <> 2
    or (select count(*) from public."User") <> 5
    or (select count(*) from public."User" where "authUserId" is not null) <> 4
    or (select count(*) from public."Profile") <> 2
    or (select count(*) from auth.users) <> 5 then
    raise exception 'Unexpected identity or partner count';
  end if;

  if (select count(*) from (values
       ('JB-LINK','link@example.com','JB-ONE'),
       ('JB-CODE','code@example.com','JB-TWO')
      ) as cases(username,email,partner)
      join public."User" u on u.username=cases.username and u.email=cases.email
      join public."Profile" p on p."userId"=u.id
      join auth.users a on a.id=u."authUserId" and a.email=u.email
      join public."Partner" r on r."referralCode"=a.raw_user_meta_data->>'jobly_referral'
      join public."User" sponsor on sponsor.id=r."userId" and sponsor.username=cases.partner
      where a.email_confirmed_at is not null and length(a.encrypted_password)>0
        and u."privacyAcceptedAt" is not null and u.role='TALENT' and sponsor.role='PARTNER'
        and not (a.raw_app_meta_data ? 'jobly_referral')
        and (select count(distinct c.sid) from public.ci_sessions c
             join auth.sessions s on c.sid=s.id and c.subject=s.user_id where c.subject=a.id)>=2
     ) <> 2 then
    raise exception 'Referral, confirmed profile or distinct sessions did not survive re-login';
  end if;

  if not exists (select 1 from auth.users a where a.email='unknown@example.com'
      and a.email_confirmed_at is not null and a.raw_user_meta_data->>'jobly_referral' is null
      and not exists (select 1 from public."User" u where u."authUserId"=a.id)
      and exists (select 1 from public."User" seed where seed.id=a.id and seed.email=a.email
        and seed."authUserId" is null and seed.username is null and seed.role='TALENT'
        and seed."privacyAcceptedAt" is null and seed."aiWelcomeCredits"=0 and seed."aiWelcomeGrantedAt" is null))
    or exists(select 1 from public."Commission")
    or has_table_privilege('ci_api','public."Commission"','INSERT') then
    raise exception 'Unknown referral was attributed or commission boundary changed';
  end if;
end $$;
commit;
select 'J091 verified in PostgreSQL: two distinct partner attributions, two re-logins, no substituted code, no commission' as result;
