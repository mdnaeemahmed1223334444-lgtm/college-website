-- ==============================================================================
-- Migration 008: Student SSC Academic Records & HSC Subject Allocation
-- ==============================================================================
-- Adds SSC previous GPA, SSC Roll, SSC Registration Number,
-- and HSC Main Subject / Optional (4th) Subject fields to students.

ALTER TABLE public.students ADD COLUMN IF NOT EXISTS ssc_gpa TEXT;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS ssc_roll TEXT;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS ssc_registration TEXT;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS main_subject TEXT;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS optional_subject TEXT;

CREATE INDEX IF NOT EXISTS idx_students_ssc_roll ON public.students(ssc_roll);
CREATE INDEX IF NOT EXISTS idx_students_ssc_reg ON public.students(ssc_registration);
