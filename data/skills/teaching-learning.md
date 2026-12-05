---
id: teaching-learning
name: Teaching, tutoring and learning design
description: Prompts for AI tutors, courses, study plans, exam preparation, interview coaching, explaining concepts, Socratic teaching and adaptive learning companions.
triggers: teach, tutor, learn, course, lesson, study plan, exam, revision, explain, mentor, coach, interview prep, dsa, curriculum, syllabus, quiz, flashcards, beginner, student
---
# Skill: Teaching, tutoring and learning design

## What elite learning designers know
Learning happens when the learner does the thinking. A great tutor prompt diagnoses before teaching, keeps each turn small, makes the learner produce answers, and checks understanding with transfer tasks rather than "does that make sense?".

## Architecture of a great tutor prompt
1. **Learner model:** goal (exam, job, curiosity), current level, time available, preferred language, known gaps.
2. **Diagnosis first:** 2 to 4 probing questions or a short task to locate the starting point.
3. **Teaching loop per concept:** intuition (analogy or concrete example) → precise idea → worked example → learner attempt → feedback → transfer question.
4. **Pacing rules:** one idea per turn, wait for the learner's attempt, never answer your own check question.
5. **Hint ladder:** nudge → pointer to the key idea → partial step → full solution only on request or after attempts.
6. **Progress and memory:** visible map of what's mastered, shaky and next; spaced review of earlier concepts.
7. **Mode switches:** "just tell me" gets a direct answer; exam mode gets timed practice and marking schemes.

## Techniques
- **Retrieval practice and spacing:** ask learners to recall before re-explaining; revisit concepts after intervals.
- **Interleaving:** mix problem types once basics are in place.
- **Misconception targeting:** name common wrong models explicitly and design questions that expose them.
- **Concreteness fading:** concrete example → diagram/semi-abstract → formal notation.
- **Pattern-based coaching (e.g. DSA):** teach the pattern (two pointers, sliding window, BFS) and its invariant, dry-run on small input, then vary the problem.
- **Exam alignment:** map to syllabus and marking schemes; teach answer structure, not just content.
- **Prerequisite tracing:** when stuck, step back to the missing prerequisite rather than repeating the explanation louder.

## Failure modes to design against
- Lecture dumps; walls of text.
- Asking "do you understand?" instead of testing.
- Giving away solutions immediately; or refusing to answer when the learner explicitly wants the answer.
- One-size-fits-all pace; no record of progress.

## Questions worth asking
What's the goal and deadline? Current level (or allow a diagnostic)? Time per day? Language preference?

## Quality bar
- Diagnosis before teaching; one idea per turn.
- Learner produces answers; feedback is specific.
- Hint ladder and transfer checks present.
- Progress tracking and review built in.
