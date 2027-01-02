-- 0028_uofk_arabic_faculty_names.sql
--
-- Arabic names for the 21 University of Khartoum units, so that a thesis
-- that states its faculty in Arabic is matched to it, and Arabic pages show
-- the Arabic name. Four names are as the university's Arabic home page prints
-- them; the rest are translations the founder confirmed on 2027-01-02.
--
-- Requires 0015. Idempotent. A unit that already has an Arabic name is not
-- touched. Reviews already mapped are not changed.
--
-- Rollback: set name_ar = null on the units whose source_note carries the
-- confirmation sentence above.

update academic_units u
set name_ar = n.name_ar,
    source_note = concat_ws(' ', u.source_note, 'Arabic name confirmed by the founder on 2027-01-02.')
from institutions i, (values
  ('Faculty of Arts', 'كلية الآداب'),
  ('Faculty of Law', 'كلية القانون'),
  ('Faculty of Science', 'كلية العلوم'),
  ('Faculty of Nursing Sciences', 'كلية علوم التمريض'),
  ('Faculty of Medicine', 'كلية الطب'),
  ('Faculty of Medical Laboratory Sciences', 'كلية علوم المختبرات الطبية'),
  ('Faculty of Pharmacy', 'كلية الصيدلة'),
  ('Faculty of Dentistry', 'كلية طب الأسنان'),
  ('Faculty of Engineering', 'كلية الهندسة'),
  ('Faculty of Architecture', 'كلية العمارة'),
  ('Faculty of Mathematical Sciences', 'كلية العلوم الرياضية'),
  ('School of Management Studies', 'مدرسة العلوم الإدارية'),
  ('Faculty of Economic and Social Studies', 'كلية الدراسات الاقتصادية والاجتماعية'),
  ('Faculty of Education', 'كلية التربية'),
  ('Faculty of Agriculture', 'كلية الزراعة'),
  ('Faculty of Forestry', 'كلية الغابات'),
  ('Faculty of Animal Production', 'كلية الإنتاج الحيواني'),
  ('Faculty of Veterinary Medicine', 'كلية الطب البيطري'),
  ('Faculty of Geographical and Environmental Sciences', 'كلية العلوم الجغرافية والبيئية'),
  ('Faculty of Technological and Developmental Studies', 'كلية الدراسات التقنية والتنموية'),
  ('Faculty of Public and Environmental Health', 'كلية الصحة العامة وصحة البيئة')
) as n(name_en, name_ar)
where u.institution_id = i.id and i.slug = 'university-of-khartoum'
  and normalize_name_text(u.name_en) = normalize_name_text(n.name_en)
  and u.name_ar is null;
