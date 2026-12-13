# Project Proposal: RO-STEM-Olimpiade | Fizică

**Echipa:** Stancioiu Adrian-Florian  
**Repo:** https://github.com/adi4pk/IapsAi-RO-STEM-OLIMPIADE-dataset.git

## 1. Rezumat

RO-STEM-Olimpiade este un proiect de construire a unui dataset structurat, în limba română, cu probleme de la olimpiadele de fizică din România. Versiunea curentă vizează exclusiv **Olimpiada Județeană de Fizică (OJF)** și **Olimpiada Națională de Fizică (ONF)**, clasele V–XII, pentru anii 1995–2026. Sursa unică este arhiva CNIC. Sunt colectate **subiectele**, nu baremele.

Fiecare problemă va avea enunțul transcris în text cu formule LaTeX, eventuale subpuncte, imagini/figuri păstrate separat și metadate de proveniență. Livrarea este în format JSONL, cu fișiere imagine asociate prin căi relative. Soluțiile nu fac parte din colectarea curentă.

## 2. De ce acest dataset?

- **Problema:** subiectele de fizică sunt publicate ca PDF-uri, cu formule, diagrame și figuri care nu se păstrează fidel la extragerea simplă a textului. Nu există în această arhivă un dataset JSONL structurat la nivel de problemă.
- **Utilizatori potențiali:** elevi și profesori care pregătesc olimpiade, cercetători și dezvoltatori de instrumente educaționale, sisteme de căutare și evaluare a modelelor AI.
- **Valoare adăugată:** probleme românești de fizică, cu trasabilitate la PDF-ul original, formule LaTeX și legături către imaginile necesare înțelegerii enunțului.

## 3. Acoperire

| Dimensiune | Versiunea curentă |
|---|---|
| Materie | Fizică |
| Clase | V–XII (5–12) |
| Ani | 1995–2026, inclusiv |
| Etape | Județeană (`OJF`), națională (`ONF`) |
| Documente | Exclusiv `subiect` |
| Limbă | Română |
| Sursă | CNIC |
| Unități de date | O înregistrare JSONL per problemă, nu per PDF |

Intervalele reprezintă **combinații de căutare**, nu garanția că fiecare document există sau este utilizabil.

## 4. Surse și colectare

**Sursă:** [Arhiva CNIC – Olimpiade de fizică](https://cnic.ro/olimpiade/)  
**Mențiune de drepturi afișată/indicată pentru proiect:** `© C. M. Niculae @ cnic.ro`  
**Licență de reutilizare:** nu a fost identificată o licență deschisă explicită; mențiunea de copyright nu reprezintă o permisiune automată de redistribuire.

### Structura CNIC

Documentele sunt accesibile ca **PDF-uri individuale**, nu ca arhive ZIP organizate pe județe. Convenția de numire observată pentru fișiere este:

`https://cnic.ro/olimpiade/docs/{an}_{etapa}_{clasa}_subiect.pdf`

Exemplu verificat: [2024_ONF_10_subiect.pdf](https://cnic.ro/olimpiade/docs/2024_ONF_10_subiect.pdf).

- `an`: 1995–2026;
- `etapa`: `OJF` sau `ONF`;
- `clasa`: două cifre, de exemplu `05`, `09`, `12`;
- tipul documentului: `subiect`.

**Proveniență:** `sursa_url` este linkul direct către PDF, iar `fisier_sursa` este numele acelui PDF. `sursa_originala` are valoarea constantă `cnic` pentru proveniența din arhiva folosită de proiect. Nu păstrăm o sursă externă alternativă în schema curentă. Convenția de numire este o ipoteză de lucru pentru intervalul istoric; documentele inexistente sau numite diferit vor fi consemnate la descărcare.

### Flux de colectare

1. Eșantionul inițial este selectat și transcris manual din PDF-urile CNIC.
2. Scriptul Node.js + TypeScript generează URL-uri din an × etapă × clasă, fără verificare preliminară `HEAD` pentru fiecare combinație.
3. Scriptul descarcă PDF-urile prin `GET`, cu limitarea concurenței și tratarea erorilor (inclusiv `404`); documentele indisponibile sunt omise și înregistrate într-un jurnal.
4. Paginile PDF sunt convertite în PNG pentru procesare.
5. Un pas OCR/AI, de implementat/validat, extrage enunțurile și formulele în LaTeX; imaginile și diagramele sunt identificate și exportate separat, când este posibil.
6. Problemele sunt segmentate, asociate cu imaginile, verificate și exportate în JSONL.

Nu se dezactivează verificarea TLS în versiunea de producție. Soluția temporară folosită local pentru testarea conectivității trebuie înlocuită cu o configurare sigură a certificatelor.

### Atribuire

- `autori` este o **listă de nume**, deoarece un subiect poate avea mai mulți profesori/autori. Se transcriu numai numele afișate explicit în document; nu se deduc autori.
- `sursa_originala` este întotdeauna `cnic`, conform convenției acestui dataset; `sursa_url` rămâne linkul exact al PDF-ului.
- Mențiunea de copyright se păstrează în metadate. Publicarea enunțurilor și imaginilor la scară largă depinde de clarificarea drepturilor de reutilizare.

## 5. Date personale și aspecte etice

- Documentele pot conține numele profesorilor care au propus sau redactat subiecte. Aceste nume sunt **date personale**, chiar dacă apar în documente publice.
- Câmpul `autori` va păstra numele așa cum sunt publicate, pentru atribuire și trasabilitate. Nu presupunem că profesorii au consimțit la redistribuirea numelor într-un dataset nou.
- Înainte de publicarea datasetului, se vor verifica temeiul și necesitatea prelucrării, informarea persoanelor și eventualele cereri de corectare/ștergere. Se va limita colectarea la nume, fără date de contact sau alte informații personale.
- Nu colectăm rezultate, clasamente, nume de elevi sau alte date fără legătură cu enunțurile.
- Repository-ul public poate conține codul, schema și exemple autorizate; PDF-urile brute și imaginile protejate nu vor fi publicate automat.

## 6. Schema JSONL

O linie JSON reprezintă **o problemă**. Câmpurile text pot conține formule în LaTeX. Căile imaginilor sunt relative la rădăcina datasetului.

| Câmp | Tip | Obligatoriu | Descriere |
|---|---|---|---|
| `id` | string | da | Identificator stabil: `fizica-{an}-{etapa}-{clasa}-p{nr}`; ex. `fizica-2024-onf-10-p1`. Dacă într-un PDF apar numerotări ambigue, se folosește ordinea din document. |
| `materie` | string | da | Valoare constantă `fizica`. |
| `clasa` | integer | da | 5–12. |
| `an` | integer | da | 1995–2026. |
| `etapa` | enum | da | `judeteana` / `nationala`. |
| `nr_problema` | integer | da | Numărul/ordinea problemei în PDF. |
| `titlu` | string / null | nu | Titlul explicit, dacă există; nu este folosit ca etichetă tematică. |
| `enunt` | string | da | Enunțul problemei, cu formule LaTeX; poate include referințe la imagini. |
| `subpuncte` | array[object] | da | Elemente `{ "litera": string, "enunt": string }`; `[]` dacă nu există. |
| `imagini` | array[string] | da | Căi relative către imagini extrase din PDF; `[]` dacă problema nu are imagini. |
| `are_figura` | boolean | da | `true` dacă problema are cel puțin o figură/diagramă asociată. |
| `autori` | array[string] | da | Numele profesorilor/autorilor menționați explicit; `[]` dacă lipsesc. |
| `sursa_url` | string (URL) | da | URL-ul direct al PDF-ului CNIC. |
| `fisier_sursa` | string | da | Numele PDF-ului sursă. |
| `sursa_originala` | string | da | Valoare constantă `cnic`. |
| `licenta` | string | da | `© C. M. Niculae @ cnic.ro` ca mențiune de copyright; nu implică licență deschisă. |
| `pagina_sursa` | integer / null | nu | Prima pagină a problemei în PDF, pentru trasabilitate. |

**Eliminări față de propunerea anterioară:** `taguri`, `judet` și `solutie` nu fac parte din schema curentă. Etapa județeană nu implică aici câte un PDF per județ, iar proiectul nu colectează bareme. Nu inventăm clasificări tematice din titluri. În locul unui singur `imagine: string`, folosim `imagini: string[]` pentru a permite **zero, una sau mai multe imagini** per problemă.

**Organizare propusă:** `data/sample.jsonl` pentru înregistrări și `data/images/{an}/{etapa}/{clasa}/{id}/` pentru figurile asociate. Fișierele brute pot rămâne local în `downloads/`, în afara distribuției publice.

**Schema formală:** `docs/schema.json` va trebui actualizată pentru aceste câmpuri și validări.

## 7. Exemplu de înregistrare

Exemplul de mai jos este **ilustrativ, cu enunț sintetic**, nu o transcriere a unui subiect real CNIC. URL-ul și denumirea PDF-ului arată doar formatul provenienței.

```json
{
  "id": "fizica-2024-onf-10-p1",
  "materie": "fizica",
  "clasa": 10,
  "an": 2024,
  "etapa": "nationala",
  "nr_problema": 1,
  "titlu": null,
  "enunt": "Un corp se deplasează cu viteza inițială $v_0$. Determinați distanța parcursă în timpul $t$, pentru mișcare uniformă.",
  "subpuncte": [],
  "imagini": ["data/images/2024/onf/10/fizica-2024-onf-10-p1/figura-01.png"],
  "are_figura": true,
  "autori": [],
  "sursa_url": "https://cnic.ro/olimpiade/docs/2024_ONF_10_subiect.pdf",
  "fisier_sursa": "2024_ONF_10_subiect.pdf",
  "sursa_originala": "cnic",
  "licenta": "© C. M. Niculae @ cnic.ro",
  "pagina_sursa": 1
}
```

Într-un eșantion real, `imagini` va conține numai căile figurilor extrase efectiv, iar enunțul și autorii vor fi preluați fidel din document.

## 8. Eșantion și dimensiune estimată

**Spațiul de căutare:** 32 ani × 2 etape × 8 clase = **512 combinații an–etapă–clasă**, deci cel mult 512 URL-uri candidate în convenția de numire presupusă. **Nu sunt 512 PDF-uri confirmate**.

Pentru o estimare orientativă, dacă fiecare PDF disponibil conține în medie **2–3 probleme**, plafonul teoretic corespunzător celor 512 combinații ar fi **aproximativ 1.024–1.536 probleme**. Acesta **nu este un inventar al arhivei**: numărul real poate fi considerabil mai mic, deoarece unele combinații nu există, denumirile pot varia și unele documente pot conține alt număr de probleme.

**Eșantion inițial propus:** 24 de probleme transcrise și verificate manual, distribuite între OJF/ONF, clase și ani disponibili. Acesta este un **obiectiv**, nu un eșantion deja colectat.

Dimensiunea finală în MB nu poate fi estimată credibil înainte de inventarierea PDF-urilor și separarea imaginilor; fișierele PNG pot domina spațiul ocupat.

## 9. Cum evaluăm utilitatea

- Verificăm fidelitatea OCR/LaTeX față de paginile originale, inclusiv formule, unități și notații fizice.
- Măsurăm acuratețea segmentării în probleme/subpuncte și corectitudinea asocierii figurilor.
- Validăm automat schema JSONL, unicitatea ID-urilor și existența căilor către imagini.
- Opțional, evaluăm 2–3 modele AI pe un subset autorizat, raportând separat performanța pe clasă și etapă.

## 10. Limitări și riscuri

- Convenția URL-urilor nu garantează disponibilitatea tuturor documentelor din 1995–2026; vor exista probabil erori de descărcare și excepții de denumire.
- Formulele, indicii, unitățile de măsură și simbolurile fizice pot fi recunoscute greșit de OCR.
- Figurile, graficele și schemele pot fi încorporate în paginile PDF, nu ca imagini separate; extragerea lor poate necesita decupare, segmentare și verificare manuală.
- Unele probleme se întind pe mai multe pagini sau folosesc aceeași figură; asocierea problemă–imagine trebuie verificată.
- Autorii nu apar neapărat pentru fiecare problemă; nu vor fi inventați.
- Nu includem soluții/bareme și nici taguri tematice în această versiune.
- Mențiunea de copyright CNIC nu dovedește o licență deschisă; distribuirea integrală a enunțurilor, PDF-urilor și imaginilor necesită clarificarea drepturilor.

## 11. Pași următori

1. Finalizarea descărcării PDF-urilor prin `GET`, cu tratarea erorilor și jurnalizarea fișierelor disponibile.
2. Conversia PDF → PNG și păstrarea legăturii dintre pagină și fișierul sursă.
3. Investigarea unei metode de separare a diagramelor/figurilor din pagini și salvarea lor ca imagini distincte.
4. Integrarea OCR/AI pentru text și formule LaTeX; segmentarea problemelor și a subpunctelor.
5. Actualizarea `docs/schema.json` și validarea înregistrărilor JSONL.
6. Crearea și verificarea manuală a eșantionului, cu atenție la autorii menționați și la drepturile de reutilizare.
7. Deduplicare, controlul calității și evaluarea utilității datasetului.
