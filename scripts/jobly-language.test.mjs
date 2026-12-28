import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detectJobLanguage as language,detectLanguageRequirements as required,normalizeJobLanguage as normalize} from '../lib/jobLanguage.ts';

const examples = [
 ['Douala', 'fr'],
 ['Technicien BTP • Yaoundé • 2026', 'fr'],
 ['L’entreprise recrute pour son siège à Douala. Anglais obligatoire.', 'fr'],
 ['Chargé de clientèle bilingue, français et anglais requis. Envoyer votre candidature.', 'fr'],
 ['Responsable élevage, poste à pourvoir à Garoua', 'fr'],
 ['Programme de travail pour les équipes de Kigali', 'fr'],
 ['Job title: nurse. Apply now — Garoua', 'en'],
 ['We are hiring a field engineer in Nairobi. French required.', 'en'],
 ['Buea: technician with skills in automation', 'en'],
 ['Job in Kampala, must speak Swahili and Arabic', 'en'],
 ['Vaga de emprego para técnico com experiência, Luanda', 'pt'],
 ['Vacante de trabajo en Malabo. Enviar candidatura.', 'es'],
 ['Nafasi ya kazi kwa waombaji wenye ujuzi', 'sw'],
 ['وظيفة مهندس مطلوب في القاهرة', 'ar']
];
for(const [sample,expected] of examples)test(sample,()=>assert.equal(language(sample,null),expected));
test('Keep source hint priority',()=>{
 assert.equal(language('nouvelle offre','Português'),'pt');
 assert.equal(language('English role','Français'),'fr');
 assert.equal(normalize('__proto__'),null);
});
test('Do not equate original language and explicit requirements',()=>{
 assert.deepEqual(required('Français exigé, anglais obligatoire.'),['en','fr']);
 assert.deepEqual(required('Franc\u0327ais courant'),['fr']);
 assert.deepEqual(required('Português obrigatório'),['pt']);
 assert.deepEqual(required('English and French required'),['en','fr']);
 assert.deepEqual(required('L’entreprise recrute à Douala.'),[]);
});
