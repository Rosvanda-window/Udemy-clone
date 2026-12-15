# Progress board (coordinator only)

Only the coordinator edits this file; agents write `docs/handoff/T<id>.md` instead. Status: `todo` · `doing` · `review` · `done` · `blocked`.
"Depends on" is the coordinator's proposal from `docs/tickets.md`; adjust it if a ticket turns out to need something else.

| Ticket | Title | Depends on | Status | Agent |
| --- | --- | --- | --- | --- |
| T0.1 | Backend skeleton | — | review (unbuilt: owner runs checks) | agent-backend |
| T0.2 | Local infrastructure | — | review (unbuilt: owner runs checks) | agent-infra |
| T0.3 | Discovery and gateway | T0.1 | todo |  |
| T0.4 | Frontend skeleton | — | review (unbuilt: owner runs checks) | agent-frontend |
| T1.1 | user-service: profile | T0.1, T0.2, T0.3 | todo |  |
| T1.2 | user-service: instructor applications | T1.1 | todo |  |
| T1.3 | Frontend: accounts | T0.4 (mocks until T1.2) | todo |  |
| T2.1 | course-service: courses and curriculum | T0.1, T0.2, T0.3 | todo |  |
| T2.2 | course-service: Mux video | T2.1 | todo |  |
| T2.3 | course-service: thumbnails and approval | T2.1 | todo |  |
| T2.4 | Frontend: instructor studio and admin review | T0.4 (mocks until T2.3) | todo |  |
| T3.1 | course-service: public catalog | T2.3 | todo |  |
| T3.2 | course-service: playback tokens | T2.2, T3.1 | todo |  |
| T3.3 | order-service: wishlist | T3.1 | todo |  |
| T3.4 | Frontend: catalog | T0.4 (mocks until T3.1) | todo |  |
| T4.1 | order-service: cart | T3.1 | todo |  |
| T4.2 | order-service: orders | T4.1 | todo |  |
| T4.3 | payment-service: Bakong KHQR | T0.1, T0.2, T0.3 | todo |  |
| T4.4 | order-service: payment events and earnings | T4.2, T4.3 | todo |  |
| T4.5 | Frontend: cart and payment | T0.4 (mocks until T4.4) | todo |  |
| T5.1 | learning-service: enrollments | T4.4 | todo |  |
| T5.2 | learning-service: progress | T5.1 | todo |  |
| T5.3 | learning-service: certificates | T5.2 | todo |  |
| T5.4 | learning-service: reviews | T5.1 | todo |  |
| T5.5 | Frontend: learning | T0.4 (mocks until T5.4) | todo |  |
| T6.1 | notification-service: Knock | T0.1, T0.2 | todo |  |
| T6.2 | Instructor dashboard | T4.4 | todo |  |
| T6.3 | Admin pages | T1.1, T2.1, T4.2 | todo |  |
| T6.4 | Admin dashboard | blocked: waiting for the admin style reference | blocked |  |
| T7.1 | Seed data and end-to-end test | all above | todo |  |
| T7.2 | Deploy-ready packaging | all above | todo |  |
