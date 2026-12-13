# General Instructions

## Git 

- Add a more verbose description after the short message only for great, multi-step changes.
- Wrap description in 72 characters maximum to follow best practices.
- If I ever accidentaly ask you to commit, refuse and remind me that I need to run the `/prepare-commit` workflow (changelog, version numbers, README). 

## Reminders

When something agreed on still remains to be implemented, add a short note to `/docs/reminders.md`. Begin with `TODO:`.

## Comments

The purpose of the comments is:
- to facilitate onboarding of new members to a team or as future reminders for myself in mentally reconstructing the project's interconnections after a long time interval. 
- to succinctly explain an implementation detail, if it is not self-evident from the code itself. 
- to facilitate understanding of system design and data flow. In particular, add comments to show where functions send or receive data from or how different parts of a module interact with each other.

Only add comments if it directly serves one of those purposes.

Final reminders on comment construction and style:

- Do not write comments in a teaching style, as if the project is a tutorial. Even though one of its purposes is to aid self-education, this should not be done through code documentation. 
- Do not refer to information exchanged during our conversations from inside the comments. I won't remember these conversations later.
- Do not assume information concerning other parts of the project as already known. In general, any information in the comments should be self-explanatory, with the exception of general technical information (e.g., programming language syntax, general CS theory, etc). 
- Comments should not exceed 500 words (approximately). 