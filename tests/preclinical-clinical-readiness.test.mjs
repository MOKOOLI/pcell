import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const component=readFileSync(new URL("../components/PreclinicalClinicalReadinessAssessment.tsx",import.meta.url),"utf8");
const page=readFileSync(new URL("../app/[lang]/research-development/page.tsx",import.meta.url),"utf8");
test("translation readiness assessment covers eight evidence domains",()=>{for(const term of ["Disease and target rationale","Model relevance","Efficacy and durability","Safety and biodistribution","Manufacturing and CMC","Potency and analytical control","Ethics, biosafety and regulatory path","Clinical feasibility and follow-up"])assert.ok(component.includes(term),term);assert.match(component,/شواهد و ارجاعات/);assert.match(component,/محدودیت‌ها و شکاف‌ها/);});
test("assessment is bilingual, bounded, printable and browser-local",()=>{assert.match(component,/localStorage\.getItem/);assert.match(component,/localStorage\.setItem/);assert.match(component,/value\.slice\(0,4000\)/);assert.match(component,/window\.print\(\)/);assert.match(component,/no data is sent to a server/);assert.match(component,/does not provide ethics approval/);});
test("research hub integrates translation readiness assessment",()=>{assert.match(page,/PreclinicalClinicalReadinessAssessment/);assert.match(page,/PRECLINICAL TO CLINICAL READINESS/);});
