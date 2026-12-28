-- Cache of publisher-supplied excerpts, no employer account or candidate data.
create table public.jobly_market_feeds (
 market text primary key check (market ~ '^[A-Z]{2}$' or market = 'LOCK'),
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
