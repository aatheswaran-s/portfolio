---
number: '003'
title: TrustVox
status: active
summary: A feedback platform where reviewers earn TVX reward points for accepted feedback. Three roles, each walled off by Postgres row-level security.
stack: [Next.js 15, React 19, TypeScript, Supabase, PostgreSQL, Grok API, Zod]
metaTitle: 'TrustVox: feedback rewards walled off by Postgres RLS — Aatheswaran S.'
metaDescription: 'Case study: a feedback platform where reviewers earn TVX points. Next.js, Supabase and row-level security keep users, clients and admins apart.'
---

## Summary

Companies post feedback forms, users answer them and earn TVX reward points when their feedback is accepted, then redeem the points for coupons. TVX is an in-app points ledger, not crypto.

## The problem

[PLACEHOLDER: why feedback platforms get gamed, and what TrustVox does about it.]

## Setup

Three roles with separate portals: **users** (answer forms, wallet, coupon store), **clients** (create forms, analytics, approvals) and **admins** (approvals, company directory, user management, realtime command centre).

- **Data isolation:** every table has row-level security policies, so a user only ever reads their own rows. Access is decided by the session's role in Postgres, not by application code.
- **Keys:** the browser only holds the public anon key. The service-role key stays server-side.
- **Writes:** every write goes through a Next.js server action validated with Zod, so nobody can mint their own reward points.
- **AI (Grok API):** critiques question quality while a client writes a form, generates questions, and summarises responses.

[PLACEHOLDER: architecture diagram goes here.]

## What broke and how I fixed it

[PLACEHOLDER]

## Lessons

[PLACEHOLDER]
