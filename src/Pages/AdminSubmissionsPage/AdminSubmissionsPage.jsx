import WorkspaceAccess from '../../Components/Workspace/WorkspaceAccess.jsx';
import SubmissionList from '../../Components/Submissions/SubmissionList/SubmissionList.jsx';
export default function AdminSubmissionsPage() {
  return <WorkspaceAccess roles={['Admin']}><SubmissionList admin /></WorkspaceAccess>;
}
