# Reflection (400-600 words)

## From first prompt to launch

I built the site in one day, 2 December 2026, four days before the deadline. I worked with Claude Code in headless mode, so every exchange has an exact prompt and a complete response in `ai/`. First I fixed the requirements, the public and private facts and the design. Only then did I ask for code. The implementation prompt repeated the exact facts the agent was allowed to publish, and `AGENTS.md` listed the grader markers and the forbidden actions. Because of this, the first version already had all eight sections in three languages. It was not correct yet: the first test run showed five sections stuck at opacity 0 until the visitor scrolled. A grader or a printout would have seen half of the page as empty. Exchange 04 fixed it, and I kept the rule that the animation may never hide content (decision D-05).

The agentic review gave 24 findings. I accepted 14, corrected 6 and rejected 4. I did not accept them blindly. Some were real bugs that I confirmed in Chrome: the filter did not update after a language change, and the open mobile menu was taller than a landscape phone screen. Others asked for things I chose not to do, such as shortening the fallback that keeps content visible. For the Student ID finding I decided that hiding the ID made no sense, because the required repository name contains it.

## What I verified

The biggest lesson was that a fix can create a new defect. The review asked for full names on the language buttons, and that change broke WCAG "label in name", which Lighthouse then reported. Lighthouse on a slow phone also showed a layout shift of 0.463 that my own trace did not catch. I added a three-line script that runs before the first paint, and the shift dropped to 0. Screenshots showed the Russian navigation breaking at 1280 px. So I treat every change as untested until the checks run again; this is why there are six numbered local runs.

I also tested the tests. Three mutations (a CDN script, an unused key, a fake password and phone number) prove that the checker really fails. The privacy scan first flagged my own AI logs, which quote patterns such as `password=`. I narrowed the rule and then proved with the mutation that real leaks are still caught.

Hosting brought problems I had not planned for. The first upload lost the folders and `.htaccess`, the host sent a 30-day cache header, and InfinityFree serves a JavaScript bot check that tools without JavaScript cannot pass. For hours after launch some requests got a "DNS Resolution Error" page because the new subdomain was still spreading. I recorded every failed deployed run with its cause instead of keeping only the good one.

## Remaining limitations

LinkedIn shows a sign-up wall to logged-out visitors, so one contact link fails the "returns 200" criterion. Kazakh and Russian need JavaScript; without it the page is in English. Texts about the current semester will go stale in January 2027. No teacher checkpoint was held, so all feedback came from tests, the AI review and the manual tester.

## Next improvement

First, I would ask a Kazakh-language teacher to proofread the Kazakh and Russian texts, because automated tests prove that every key is translated but not that it reads naturally, and I wrote and checked them myself. Second, I would move the date-dependent texts into one place with a "last updated" date, so that a new semester needs one edit instead of three dictionaries.
