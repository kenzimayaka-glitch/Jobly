-- E2E-only numeric precision reconciliation rehearsal. PROD precision is authoritative.
-- No persistent changes. Execute with ON_ERROR_STOP=1 and the full script in one session.
BEGIN;
SET LOCAL lock_timeout='1500ms';
SET LOCAL statement_timeout='20s';
CREATE TEMP TABLE jobly_numeric_scope(t text,c text,p int,s int,PRIMARY KEY(t,c)) ON COMMIT DROP;
INSERT INTO jobly_numeric_scope VALUES
('JiaMemory','confidence',5,4),
('PartnerMonthlyPerformance','growthPercentVsPrevious',8,2),
('PartnerMonthlyPerformance','objectivePercent',7,2),
('PartnerMonthlyPerformance','performanceIndex',10,2),
('PartnerPerformanceDaily','daysAhead',8,2),
('PartnerPerformanceDaily','objectivePercent',7,2),
('RecruitmentApplicationAssessment','atsScore',5,2),
('RecruitmentApplicationAssessment','profileCompleteness',5,2),
('RecruitmentCriterion','weight',6,3),
('RecruitmentDecision','scoreTotal',8,3),
('RecruitmentDecisionPolicy','cvWeight',6,3),
('RecruitmentDecisionPolicy','interviewWeight',6,3),
('RecruitmentDecisionPolicy','testWeight',6,3),
('RecruitmentDecisionVote','score',8,3),
('RecruitmentInterviewJury','weight',6,3),
('RecruitmentInterviewVideoSession','participantMinutes',12,2),
('RecruitmentShortlist','score',5,2),
('RecruitmentTestQuestion','points',8,2),
('RecruitmentTestSession','score',8,2),
('RecruitmentTestSignal','score',5,2);
DO $validate$
DECLARE x record; bad bigint;
BEGIN
 FOR x IN SELECT * FROM jobly_numeric_scope ORDER BY t,c LOOP
  IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=x.t AND column_name=x.c AND data_type='numeric' AND numeric_precision IS NULL AND numeric_scale IS NULL)
  THEN RAISE EXCEPTION 'Unexpected source precision %.%',x.t,x.c; END IF;
  EXECUTE format('LOCK TABLE public.%I IN ACCESS EXCLUSIVE MODE',x.t);
  EXECUTE format('SELECT count(*) FROM public.%I WHERE %I IS NOT NULL AND (%I::text IN (''NaN'',''Infinity'',''-Infinity'') OR abs(round(%I,%s))>=power(10::numeric,%s) OR %I<>round(%I,%s))',x.t,x.c,x.c,x.c,x.s,x.p-x.s,x.c,x.c,x.s) INTO bad;
  IF bad<>0 THEN RAISE EXCEPTION 'Loss or overflow in %.%: %',x.t,x.c,bad; END IF;
  EXECUTE format('ALTER TABLE public.%I ALTER COLUMN %I TYPE numeric(%s,%s)',x.t,x.c,x.p,x.s);
  IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=x.t AND column_name=x.c AND numeric_precision=x.p AND numeric_scale=x.s)
  THEN RAISE EXCEPTION 'Postcondition failed %.%',x.t,x.c; END IF;
 END LOOP;
END $validate$;
SELECT 'JOBLY_NUMERIC_REHEARSAL_OK' AS verdict,20 AS columns;
ROLLBACK;
