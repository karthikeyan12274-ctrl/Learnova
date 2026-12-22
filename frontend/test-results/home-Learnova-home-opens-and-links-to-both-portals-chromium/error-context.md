# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: home.spec.ts >> Learnova home opens and links to both portals
- Location: tests\home.spec.ts:3:1

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator:  getByRole('link', { name: 'Student portal' })
Expected: "/student"
Received: "http://127.0.0.1:4300/student"
Timeout:  5000ms

Call log:
  - Expect "toHaveAttribute" getByRole('link', { name: 'Student portal' }) with timeout 5000ms
  - waiting for getByRole('link', { name: 'Student portal' })
    14 × locator resolved to <a routerlink="/student" ng-reflect-router-link="/student" href="http://127.0.0.1:4300/student">Student portal</a>
       - unexpected value "http://127.0.0.1:4300/student"

```

```yaml
- link "Student portal":
  - /url: http://127.0.0.1:4300/student
```