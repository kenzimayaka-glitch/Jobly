-- Cache of publisher-supplied excerpts, no employer account or candidate data.
create table public.jobly_market_feeds (
 market text primary key check (market ~ '^[a-z-]{1,64}),
 checked_at timestamptz, next_at timestamptz not null default 'epoch',
 state text not null default 'EMPTY' check (state in ('EMPTY','OK','HOLD','HTTP_HOLD','UNSUPPORTED','THROTTLED')),
 raw_count integer not null default 0 check (raw_count between 0 and 100),
 expires_at timestamptz, etag text check (length(etag)<=200),
 items jsonb not null default '[]' check (jsonb_typeof(items)='array' and jsonb_array_length(items)<=100),
 check (state='OK' or (expires_at is null and items='[]'::jsonb))
);
alter table public.jobly_market_feeds enable row level security;
revoke all on public.jobly_market_feeds from public,anon,authenticated,service_role;
grant select, update on public.jobly_market_feeds to service_role;
insert into public.jobly_market_feeds(market) select unnest(array['LOCK','ALL','engineering-and-development','data-and-analytics','product-and-project-management','customer-support-and-success','legal-and-compliance','writing-and-content','translation-and-localization','healthcare-and-clinical','education-and-training','consulting-and-strategy','design-and-creative','sales-and-business-development','marketing-and-growth','hr-and-people-operations','finance-and-accounting','operations-and-administration','science-and-research','media-and-entertainment','nonprofit-social-impact-and-other','travel-and-hospitality','sports-and-fitness','fashion-beauty-and-lifestyle']);
 or market in ('LOCK','ALL')),
 checked_at timestamptz, next_at timestamptz not null default 'epoch',
 state text not null default 'EMPTY' check (state in ('EMPTY','OK','HOLD','HTTP_HOLD','UNSUPPORTED','THROTTLED')),
 raw_count integer not null default 0 check (raw_count between 0 and 100),
 expires_at timestamptz, etag text check (length(etag)<=200),
 items jsonb not null default '[]' check (jsonb_typeof(items)='array' and jsonb_array_length(items)<=100),
 check (state='OK' or (expires_at is null and items='[]'::jsonb))
);
alter table public.jobly_market_feeds enable row level security;
revoke all on public.jobly_market_feeds from public,anon,authenticated,service_role;
grant select, update on public.jobly_market_feeds to service_role;
insert into public.jobly_market_feeds(market) select unnest(array['LOCK','AO','BF','BI','BJ','BW','CD','CF','CG','CI','CM','CV','DJ','DZ','EG','ER','ET','GA','GH','GM','GN','GQ','GW','KE','KM','LR','LS','LY','MA','MG','ML','MR','MU','MW','MZ','NA','NE','NG','RW','SC','SD','SL','SN','SO','SS','ST','SZ','TD','TG','TN','TZ','UG','ZA','ZM','ZW']);
create function public.jobly_publisher_market(code text) returns jsonb
language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(row_data order by row_data->>'listedAt' desc),'[]'::jsonb)
 from (
 select v||jsonb_build_object('expires_at', f.expires_at) row_data
 from public.jobly_market_feeds f cross join lateral jsonb_array_elements(f.items) v
 where code ~ '^[A-Z]{2}$' and f.state='OK' and f.expires_at>now()
 and (v->'eligible') ? code
 order by v->>'listedAt' desc, f.checked_at desc limit 500
 ) q
$$;
revoke all on function public.jobly_publisher_market(text) from public,anon,authenticated;
grant execute on function public.jobly_publisher_market(text) to service_role;
