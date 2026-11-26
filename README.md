# MoonFox Front

React, Redux Toolkit and Vite storefront with artist and administrator workspaces.

## Development

```powershell
npm install
npm run dev
```

Set `VITE_API_URL` to your backend API URL. The default is `http://localhost:4000/api/`.
Authentication uses HTTP cookies; the backend must allow your frontend origin.

## Product submissions

| Route | Access | Purpose |
| --- | --- | --- |
| `/submissions` | Creator | Private submission list with search, statuses, pagination and an Add a product dialog |
| `/submissions/:submissionId` | Owner or Admin | Edit, review, withdraw, resubmit and view history |
| `/admin/submissions` | Admin | Review queue, filters and artist-specific lists |

Artists can save drafts and edit pending, rejected or withdrawn submissions.
The profile has one **Submissions** link. Artists create products in a dialog
opened by **Add a product** on the submissions page. The former
`/submissions/new` URL redirects to the list.
Administrators approve or reject pending work; rejection requires a reason.
Approval publishes a product. Approved submissions are read-only. Notification
counts refresh every minute and when returning to the window. Artists and admins
open notifications from the header bell in a popover, with pagination,
unread highlighting and read acknowledgements. Concurrent edits
return a conflict, with an option to load the latest version and keep local edits.

The collection field supports selecting an existing collection or proposing a
new name. New proposals use `newCollectionName` instead of `collectionName` in
the request. A proposal is retained in drafts and rejected submissions; the
backend creates or reuses the collection only when the product is approved.
Names allow 1–120 characters after trimming and collapsing whitespace. Admins
see the proposal and its effect before approving the product.

Photos are optional when sending a product for review. If no photos are present,
the form automatically creates an 800 x 800 PNG cover with a pastel background
and the product name before uploading. Existing photos are preserved. Incomplete
drafts can stay without photos; covers are generated when submitted for review
or when saving a pending submission or a published product in the admin editor.
The cover uses the same multipart upload as other photos.

Product photos use centered square crops in upload previews, the home page,
catalog, profiles, basket, submission review and product details. Cropping is
applied when displaying the image; the uploaded original remains intact.

Use the current MoonFox_Back with collection proposal support. MongoDB must
support transactions (Atlas or a replica set). The older moderation-only payload
in `backend-update/` is retained for reference and is not needed for this backend.

## File organization

| Area | Folder |
| --- | --- |
| Theme and notification popovers | `src/Components/Popovers/` |
| Submission form and list | `src/Components/Submissions/` |
| Workspace access and shared styles | `src/Components/Workspace/` |
| Submission pages | `src/Pages/SubmissionsPage/`, `NewSubmissionPage/`, `SubmissionDetailPage/` |

Both header panels use Radix Popover for focus, dismissal, portals and positioning
within the viewport. Notification content has its own stylesheet, separate from
the popover trigger and container.

## Checks

```powershell
npm run lint
npm test
npm run test:render
npm run build
```

`npm test` covers form validation, status permissions, request serialization,
concurrent response handling and account cleanup. `test:render` renders the
actual page modules with controlled Redux data, without a live backend.
