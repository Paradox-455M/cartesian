# What was checked in the DSA content

Deep dives (22 chapters) and worked problems (44) were written in one pass and then checked. No
person has reviewed the text.

## By tests

`src/content/solutions.test.ts` runs every approach on the written examples and on 300 small random
inputs per problem; all approaches of a problem must agree. This shows the code is consistent, not
that the explanations, complexities or constraints are right.

## By a second pass

A separate agent checked complexities against the code, recomputed the traced examples, compared
prompts and constraints with LeetCode's statements for all 44 problems, and timed the main
approaches near maximum sizes. Corrected from its findings: the grid type in Number of Islands (it
failed on LeetCode's strings), three complexities, a Unicode example that showed two identical
characters, one constraint, and several smaller statements. A code review added the layout fix for
long examples on phones.

## Not checked

- Nothing was submitted to LeetCode. Its function names can differ from ours, and its Python
  recursion and time limits were not verified.
- Facts in lesson prose were checked from the reviewers' knowledge, not against a cited source.
