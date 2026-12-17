# Learn SignalDesk by following one incident

Open the app beside your editor. Before each click, predict what the database and the screen will show. Then check your prediction in the browser Network panel.

## 1. Start with the rules

Read [rules.js](../src/rules.js). In Python terms, priorities and statuses are lists. The nextStatus object acts like a dictionary.

```js
nextStatus["Open"]           // "Investigating"
nextStatus["Investigating"]  // "Resolved"
nextStatus["Resolved"]       // undefined, so there is no next step
```

**Why share this file?** Both the button and the API need the same answer. Only the API can enforce it because a client can send requests without using the page.

## 2. Follow a report from form to database

Open [main.jsx](../src/main.jsx). Search for each function in order.

1. **ReportForm** displays inputs. The browser normally navigates when a form submits. Calling preventDefault keeps React on the page. FormData reads the inputs by name and Object.fromEntries makes a plain object.
2. **App** passes onReport as a prop. Think of a prop as an argument to a function. Here the argument is itself a function that calls save.
3. **save** sets busy to disable repeat clicks. **request** converts the object to JSON and calls fetch. Await lets the function pause while other work continues. An HTTP 400 still produces a response, so the code checks response.ok explicitly.
4. In [app.js](../app.js), express.json parses the request. The POST handler selects only title, service and priority. Mongoose validates the document and defaults status to Open. MongoDB stores it. Express returns 201 with the saved record and its ID.
5. Back in save, setItems creates a new array with the saved item first. React renders the updated cards. The form resets only on success.

Try this request body in your head. What happens if a client also sends status set to Resolved?

```json
{"title":"Login fails","service":"Accounts","priority":"High"}
```

The server ignores a supplied status during creation. Find the Incident.create call to explain why.

## 3. Follow a status change

**IncidentCard** reads item and busy from its props. Its advance function sends the next status and the resolution text to PATCH. Express looks up the ID, checks the transition and writes the change. A required note records what actually fixed the issue.

**Why check status twice?** Imagine two people viewing the same investigating incident. Both submit different fixes. The update matches the ID and the previous status together. Once one update succeeds, the other no longer matches. The second user gets a 409 and can refresh rather than silently overwrite the first fix.

React uses map to replace only the matching incident. In Python, the idea is:

```python
items = [saved if row["_id"] == saved["_id"] else row for row in items]
```

## 4. Refresh and verify

useState remembers items, filter, error and busy while the page is open. Refreshing clears that memory. useEffect with an empty dependency list loads records when App mounts. MongoDB provides persistence. Filtering uses Array.filter and makes no network request.

Read [server.js](../server.js) last. It connects to MongoDB before listening. Keeping app.js separate lets [Supertest](../tests/incidents.test.js) call the same routes without running the normal server on port 4100.

## Questions to practice aloud

| Question | Point to demonstrate |
| --- | --- |
| Why React? | One state change updates both cards and counts. Show setItems. |
| Why Express and Node? | Node runs JavaScript outside the browser. Express maps HTTP methods and paths to functions. |
| Why MongoDB and Mongoose? | One self-contained incident fits a document. Mongoose defines required fields, defaults and allowed choices. A relational table would also work. |
| Why PATCH? | A transition changes selected fields. The original title and service remain intact. |
| How do errors differ? | 400 invalid input, 404 missing report, 409 conflicting change, 500 unexpected server failure. |
| Why no delete button? | Keeping the fix makes past incidents useful. There is no permanent deletion workflow. |
| How would you scale it? | The board currently loads every record. Add server-side filtering, pagination and indexed queries as data grows. |

## Prove you understand it

1. Add a Critical priority to rules.js. Rebuild, restart, create a report and check the saved priority. Give it a distinct text color in style.css.
2. Add a test for a 101-character title. Predict the status code before running npm test.
3. Explain why a page refresh keeps the report but resets the selected filter.

If using Code0, record the real prompt, recommendation, your decision, the check you ran and its actual outcome. These exercises are suggestions, not completed activities.
