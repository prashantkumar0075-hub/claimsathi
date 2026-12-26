# ClaimSathi

**An on-device agent that checks every cut in an Indian health-insurance claim, says who should bear it, and writes the letters.**

[Open ClaimSathi](https://prashantkumar0075-hub.github.io/claimsathi/) · Built for the Cosmicraft Labs AI Agent Hackathon 2026, Open Innovation track, by team First Divergence (Prashant Kumar).

![The result for a gallbladder surgery claim. Each cut is sorted by who should bear it: the insurer, the hospital or the patient.](docs/result.png)

## The problem

A health claim in India is often settled for less than the bill. The insurer sends a table of deductions with remarks such as "proportionate deduction 37.5%" or "non-payable item". Most families cannot tell which cuts are fair, so they pay the difference.

The existing help stops short. Insurer apps show the claim status. Advice pages explain the rules in general. Nobody goes through your table line by line.

There is a second gap. People assume that every cut is between them and the insurer. It is not. IRDAI's own lists make some items the hospital's responsibility, because they are already part of the room or procedure charge. So each cut has one of three owners:

| Owner | Example | What to do |
| --- | --- | --- |
| The insurer | The room-rent percentage was applied to medicines | Ask the insurer to pay it back |
| The hospital | An admission kit billed on top of the room charge | Ask the hospital to reverse it |
| You | Room rent above your policy limit | Accept it, and keep the complaint strong |

Health insurance complaints rose 41% to 1,37,361 in FY25 ([IRDAI annual report, as reported by Angel One](https://www.angelone.in/news/personal-finance/irdai-data-reveals-41-spike-in-health-insurance-grievances-over-claim-settlements-in-fy25)).

## What the agent does

Give it a settlement letter, and the bill and policy if you have them, as PDFs, photos or text. It then works towards one goal: **every rupee that was cut has an owner, and anyone who owes you money has a letter.**

1. **Reads** the papers and compares the settlement with the bill.
2. **Sorts** each line: medicine, test, implant, room-linked fee, or one of the 146 items on IRDAI's lists.
3. **Checks** each cut against the rule for its kind and shows the working.
4. **Decides what to ask.** It tries every possible answer to a missing fact first. It asks only if the answer can move money, and starts with the question worth the most.
5. **Works it out again** after each answer.
6. **Checks its own sums**, then writes to the insurer, the hospital, both or neither.
7. **Traces every amount** in the letters back to your papers before you see them.
8. **Sets the dates** for IRDAI and the ombudsman, and finds the right ombudsman office out of 18.

You can then ask questions in English, Hindi or Hinglish, such as "dawai ka paisa kyu kata" or "what if I had taken a cheaper room?"

### Three claims to try

| Claim | What it shows |
| --- | --- |
| **Sunita Verma**, gallbladder surgery | The insurer cut 37.5% from everything. The agent finds ₹28,383.75 that is clearly wrong and asks about the ₹33,900 that depends on how the hospital bills. |
| **Thomas Kurian**, angioplasty | A percentage cut on ICU, a co-payment worked out on the wrong base, a bill item the settlement never mentions, and a payment 23 days late. The agent does not know what a "TR band" is, sees that no answer would change who pays, and does not ask. |
| **Meenakshi Iyer**, dengue | A fair settlement. The agent tells her not to complain to the insurer and writes only to the hospital. |

The people, hospitals and insurers in these papers are invented.

## Why it is an agent and not a calculator

There is no fixed sequence. [`plan()`](src/agent/agent.ts) looks at what is known and picks the next tool. The three claims above take different paths: one asks two questions, one asks one and skips one, one asks nothing and ends early. A new fact makes earlier conclusions stale, so the agent goes back and checks again.

```mermaid
flowchart LR
  P[Papers] --> S[(What is known)]
  S --> D{Plan the next step}
  D --> T[Tools: read, sort, compare meaning, check, weigh, sum, find, date, write, trace]
  T --> S
  D -->|only if money depends on it| Q[Ask the person]
  Q -->|earlier results dropped| S
  D -->|every cut has an owner| L[Letters and dates]
```

### The AI model, and why it is a small one

The language model is [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2), 23 MB, running in the browser through ONNX Runtime. It does two jobs:

- **Placing lines the dictionary has never seen.** "Artificial hip joint" is placed as an implant by meaning. Below a trust threshold the agent asks the person instead of guessing.
- **Understanding questions.** On 30 questions written after the word cues were fixed, cues alone understood 15. With the model it was 26.

We first tried to let a small chat model run the agent on the device. Each had to call the right one of seven tools for 34 questions about a claim, then put a result into words. The script is in [`eval/model-comparison`](eval/model-comparison).

| Model on the device | Right tool, of 34 | What went wrong |
| --- | --- | --- |
| Qwen3.5 0.8B | 23 | Good wording, 7 seconds for each question on a GitHub Actions CPU |
| LFM2.5 350M | 21 | Answered "the total is 70" when the tool said ₹28,384 |
| Qwen3 0.6B | 18 | Added the three owners together and reported ₹77,000 to be paid |
| Granite 4.0 350M | 3 | Swapped the hospital's share and the patient's share |
| LFM2.5 1.2B | not finished | Ran out of the 12 minutes allowed |
| **MiniLM 23 MB, by meaning alone** | **30** | 3 milliseconds for each question |

A complaint with one invented amount is worse than no complaint. So the model handles meaning, plain code handles money, and the amount check guards the letters.

### Privacy

Medical bills are sensitive. Everything runs on the device: the model, PDF reading and photo recognition are all served from this site, and the browser test fails if the page contacts any other host.

## The rules it uses

| Rule | Source |
| --- | --- |
| A percentage cut may not touch pharmacy and consumables, implants and devices, or diagnostics. It never applies to ICU charges, or where the hospital has one rate for all rooms. | IRDAI/HLT/REG/CIR/151/06/2020, 11 June 2020 |
| 68 optional items. Another 78 are part of the room, procedure or treatment charge and are not to be billed separately. | IRDAI/HLT/REG/CIR/176/09/2019, 27 September 2019, Annexure I |
| A partial refusal must refer to specific policy terms. | Master Circular on Health Insurance Business, 29 May 2024, para 17 |
| Settlement within 15 days, then interest at the bank rate plus 2%. | Master Circular on Protection of Policyholders' Interests, 5 September 2024 |
| The insurer has two weeks to resolve a complaint. | IRDAI policyholder site |
| The ombudsman is free, up to ₹50 lakh, within one year. | Council for Insurance Ombudsmen |

**Limits.** This is not legal advice. The 2024 master circular replaced many older circulars, and we could not read its list of replaced ones, so the letters rest first on the policy wording, which insurers had to bring in line with the 2020 circular. Limits on single treatments, waiting periods and full rejections are outside what it checks. Photo reading depends on the photo, which is why you confirm every number before the check starts.

## Tests

```bash
npm ci
npm test                  # unit tests
./scripts/get-model.sh    # fetches the 23 MB model
npm run dev
```

- **Money:** 1,000 random claims, each checked so that every cut is shared out in full and every amount in the letter can be traced.
- **Sorting:** 107 labelled bill lines in the way hospitals print them. The author of the dictionary also wrote these labels, so treat the score as a regression test and not as accuracy in the field.
- **Browser:** the built site is driven in Chromium with the real model: three claims, PDF upload, both languages, phone width, WCAG AA checks.

Every push runs all of it, and the site is published only if it passes.

## Built with

TypeScript, Preact, Vite, Transformers.js, PDF.js, Tesseract.js and the Anek typefaces. Hosted on GitHub Pages. No server, no keys, no accounts. Written during the hackathon window of 26 to 27 December 2026 with Claude Code as the coding assistant.

[MIT licence](LICENSE)
