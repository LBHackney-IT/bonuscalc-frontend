import { Factory } from 'fishery'

const dataAdminUserFactory = Factory.define(() => ({
  name: 'A Data Admin',
  email: 'a.data_admin@hackney.gov.uk',
  roles: ['data_admin'],
  hasRole: true,
  hasDataAdminPermissions: true,
}))

export const dataAdmin = dataAdminUserFactory.build()
