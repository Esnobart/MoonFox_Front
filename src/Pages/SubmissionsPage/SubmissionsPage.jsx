import WorkspaceAccess from '../../Components/Workspace/WorkspaceAccess.jsx';
import SubmissionList from '../../Components/Submissions/SubmissionList/SubmissionList.jsx';
export default function SubmissionsPage() {
  return <WorkspaceAccess roles={['Creator']}><SubmissionList /></WorkspaceAccess>;
}
