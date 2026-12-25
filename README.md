# Receipts

**Does the résumé hold up?** Paste a résumé and see what public records say about the claims in it. Each claim gets one of three answers, with the record behind it:

- **Backed up:** the public record names this person.
- **Ask about this:** the record and the résumé disagree, with a question to ask the candidate.
- **Could not confirm:** no record settles it. This is normal and never counts against anyone.

There is no score, no pass or fail, and the word "fake" never appears.

Made for Hack the Halls (DevSpot), "Prove the Candidate Is Real". Area: **Resume and profile authenticity**.

Live: https://resume-receipts-farb.vercel.app
Demo video (73 seconds, captions, no sound): [film/receipts-demo.mp4](film/receipts-demo.mp4)

## Try it
Open the app and press **Try a made-up résumé**. No account, install or key. To run it yourself: `cd app && python3 -m http.server`, then open the address it prints.

## What it checks
| Claim | Record | When it asks |
| --- | --- | --- |
| A tool used in a past job | Year the tool was first public | The job ended before the tool existed |
| Years of experience with a tool | Same | More than one year longer than the tool has existed |
| "I created this package" | npm, PyPI | The package is missing, credited to someone else, or first published more than a year later than claimed |
| A paper with a DOI | Crossref | The author list does not include this name |

It does not check employers, degrees or identity.

## Measured error rates
168 synthetic résumés: 84 honest, 84 with one fabricated claim.

| | Result |
| --- | --- |
| Honest résumés wrongly questioned | **0 of 84** |
| Fabricated résumés questioned | **52 of 84** |
| Fabrications that contradict a record it reads | 52 of 52 |
| Fabrications that leave no trace, or only a shared title | 0 of 32 |

Read these with care. The same AI (Claude) wrote the checker and the test résumés, so they show that the rules work as intended, not how often real applicants would be flagged. We have no real-world rate and no breakdown by group.

The first run, on 120 of these résumés, wrongly questioned 1 of 60 honest ones: the letter Ł in a name did not match its plain spelling. We fixed that and ran the set again. While adding papers, a live lookup by title returned a different paper with the same title. A title match alone can now back a claim up but never raises a question.

The honest group is built from cases that are easy to get wrong: initials and accents in names, people who used a tool in its first year, contributors and co-maintainers the registry does not list, and papers that share a title.

Repeat it: `npm test` and `npm run eval`. `test/make-set.mjs` rebuilds the set from live registries.

## Privacy and consent
- The résumé is read inside the browser tab. It is not uploaded or stored, and there is no server, account, cookie or analytics.
- Only the package name, DOI or paper title is sent to npm, PyPI or Crossref. The candidate's name is not sent. The page's security policy blocks every other address.
- Tell candidates you use it. They can run it first, and the copied report is written to be shared with them.

## For a five-person team
Paste, read, copy the report into the candidate's notes in your hiring system. About a minute each, with nothing to set up.

## Limits
- A false claim with no public trace is not caught.
- Someone who published under another name may be asked about their own work. That is why it is a question.
- Résumés with unusual layouts may be read incompletely. Dates are compared by year.
- Tool release years are a hand-made list of 35 tools in `app/lib/tech.js`.
- We tried checking employers' founding years and left it out. Companies merge and rename, and people list the current name.

## Disclosure
Everything was made during the hackathon, starting on 24 December 2026 US time. No prior code. Claude (Anthropic) wrote the code, tests and text under the entrant's direction. It uses plain JavaScript with no libraries, plus the public npm, PyPI and Crossref services.
