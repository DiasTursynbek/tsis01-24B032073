# Manual user test — checklist

Moderator: Dias Tursynbek. Tester: one friend (named only as "Tester 1" — no names or photos of other people are published).
The tester uses their own phone on the deployed HTTPS site and, for task 8, a laptop. The moderator reads each task aloud, does not help, and writes down what actually happened, how long it took and the tester's words.
Results are recorded in `results.md` in this folder and in `docs/tests.csv` (rows T-35 … T-47 for tasks M-01 … M-09).

| Task | What the tester is asked to do (said in Russian or Kazakh) | Checks | Pass if |
| --- | --- | --- | --- |
| M-01 | Open the link on your phone. Switch the site to Kazakh, then Russian, then English. | AC-01, AC-02 | All three switches found without help; no English left after switching |
| M-02 | Choose Russian and reload the page. | AC-03 | The page opens in Russian again |
| M-03 | Using the menu, go to "Projects". | AC-05 | Menu opens, link moves to Projects, menu closes |
| M-04 | Where and when does Dias study? Which subjects were in semester 4? | AC-06, AC-07 | Correct answer in under 1 minute; no grades visible |
| M-05 | Which competitions did he take part in? How can you contact him? | AC-08, AC-10 | Finds ICPC/Decentrathon and the GitHub/LinkedIn links |
| M-06 | What does the site store about you? | AC-11 | Finds the privacy section and explains it in their own words |
| M-07 | In "Subjects" type one letter and press Search; then type "data". | AC-18, AC-19 | Sees the error message in the current language; then only matching subjects |
| M-08 | On a laptop, without the mouse: get to the language buttons and switch to Kazakh with the keyboard. | AC-16 | Focus is visible at every step; Enter/Space switches the language |
| M-09 | Scroll the page to the end on the phone. Did anything move sideways, look broken or sound unnatural (especially Kazakh/Russian)? | AC-04, NFR-02, translations | No sideways scrolling; all remarks written down |

Record for each task: result (pass / pass with difficulty / fail), time, the tester's comment, and any fix made afterwards.
Also record: date, device and browser, language the tester chose, and the tester's overall comments.
