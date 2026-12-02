import FailedWorkOrdersPage from '@/components/FailedWorkOrdersPage'
import { DATA_ADMIN_ROLE } from '@/utils/user'

export const getServerSideProps = async (ctx) => {
  const { query } = ctx

  return {
    props: {
      query: query,
      currentPage: 'failed-work-orders',
    },
  }
}

FailedWorkOrdersPage.permittedRoles = [DATA_ADMIN_ROLE]

export default FailedWorkOrdersPage
