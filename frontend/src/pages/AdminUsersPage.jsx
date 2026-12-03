import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Briefcase, ShieldCheck, ShieldOff } from 'lucide-react';
import { adminApi } from '../api/admin';
import { formatDate } from '../utils/formatters';
import ConfirmationDialog from '../components/ConfirmationDialog';
import DataTable from '../components/DataTable';
import ErrorBanner from '../components/ErrorBanner';
import FilterToolbar from '../components/FilterToolbar';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../components/Toast';

const VALID_ROLES = new Set(['student', 'recruiter', 'admin']);
const VALID_ACTIVE = new Set(['true', 'false']);

export default function AdminUsersPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlRole = VALID_ROLES.has(searchParams.get('role') || '')
    ? searchParams.get('role')
    : '';
  const urlIsActive = VALID_ACTIVE.has(searchParams.get('isActive') || '')
    ? searchParams.get('isActive')
    : '';
  const urlSearch = searchParams.get('search') || '';

  const [roleFilter, setRoleFilter] = useState(urlRole);
  const [isActiveFilter, setIsActiveFilter] = useState(urlIsActive);
  const [search, setSearch] = useState(urlSearch);

  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [error, setError] = useState(null);

  const [confirmUser, setConfirmUser] = useState(null);
  const [reason, setReason] = useState('');
  const [updating, setUpdating] = useState(false);
  const [dialogError, setDialogError] = useState(null);

  // Keep local state synchronized if the user navigates via sidebar links
  useEffect(() => {
    setRoleFilter(urlRole);
    setIsActiveFilter(urlIsActive);
    setSearch(urlSearch);
  }, [urlRole, urlIsActive, urlSearch]);

  const syncQueryParams = useCallback(
    (nextRole, nextIsActive, nextSearch) => {
      const next = new URLSearchParams();
      if (nextRole) next.set('role', nextRole);
      if (nextIsActive) next.set('isActive', nextIsActive);
      if (nextSearch.trim()) next.set('search', nextSearch.trim());
      setSearchParams(next, { replace: true });
    },
    [setSearchParams]
  );

  const loadUsers = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await adminApi.listUsers({
          page,
          limit: 20,
          role: roleFilter || undefined,
          isActive: isActiveFilter || undefined,
          search: search.trim() || undefined,
        });
        setUsers(res.data || []);
        setPagination(
          res.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 }
        );
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [roleFilter, isActiveFilter, search]
  );

  useEffect(() => {
    loadUsers(1);
  }, [loadUsers]);

  function handleRoleChange(value) {
    setRoleFilter(value);
    syncQueryParams(value, isActiveFilter, search);
  }

  function handleIsActiveChange(value) {
    setIsActiveFilter(value);
    syncQueryParams(roleFilter, value, search);
  }

  function handleSearchChange(value) {
    setSearch(value);
    syncQueryParams(roleFilter, isActiveFilter, value);
  }

  function handleClearFilters() {
    setRoleFilter('');
    setIsActiveFilter('');
    setSearch('');
    setSearchParams({}, { replace: true });
  }

  function openStatusDialog(user) {
    setConfirmUser(user);
    setReason('');
    setDialogError(null);
  }

  async function handleConfirmStatusChange() {
    if (!confirmUser) return;
    const id = confirmUser._id || confirmUser.id;
    const nextIsActive = !confirmUser.isActive;
    setUpdating(true);
    setDialogError(null);

    try {
      await adminApi.updateUserStatus(id, {
        isActive: nextIsActive,
        reason: reason.trim() || undefined,
      });
      toast.success(
        nextIsActive ? 'Account activated' : 'Account suspended',
        `${confirmUser.fullName} (${confirmUser.email}) is now ${
          nextIsActive ? 'active' : 'suspended'
        }.`
      );
      setConfirmUser(null);
      setReason('');
      await loadUsers(pagination.page);
    } catch (err) {
      setDialogError(err?.message || 'Failed to update account status.');
    } finally {
      setUpdating(false);
    }
  }

  const hasActiveFilters = Boolean(roleFilter || isActiveFilter || search.trim());
  const isRecruiterView = roleFilter === 'recruiter';

  const columns = [
    {
      key: 'fullName',
      header: 'User',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-[#F4F4F8]">{row.fullName}</p>
          <p className="truncate font-mono text-xs text-[#8E92A4]">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => (
        <StatusBadge
          variant="info"
          label={
            row.role
              ? row.role.charAt(0).toUpperCase() + row.role.slice(1)
              : 'User'
          }
        />
      ),
    },
    {
      key: 'isActive',
      header: 'Account Status',
      render: (row) => (
        <StatusBadge
          status={row.isActive ? 'active' : 'suspended'}
          icon={
            row.isActive ? (
              <ShieldCheck className="h-3 w-3" />
            ) : (
              <ShieldOff className="h-3 w-3" />
            )
          }
        />
      ),
    },
    {
      key: 'createdAt',
      header: 'Joined',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-[#8E92A4]">
          {formatDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => {
        const isSuspending = Boolean(row.isActive);
        return (
          <div className="flex flex-wrap items-center gap-2">
            {row.role === 'recruiter' && (
              <Link
                to="/admin/jobs"
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#292938] bg-[#0B0B10] px-2.5 text-xs font-medium text-[#C5C7D0] transition-colors hover:bg-[#292938] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
              >
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Job Oversight</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => openStatusDialog(row)}
              className={`inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10] ${
                isSuspending
                  ? 'border-rose-800/70 bg-rose-950/50 text-rose-300 hover:bg-rose-900/60 hover:text-white'
                  : 'border-[#8275FF]/50 bg-[#8275FF]/15 text-[#8275FF] hover:bg-[#8275FF] hover:text-[#0B0B10]'
              }`}
            >
              {isSuspending ? 'Suspend' : 'Activate'}
            </button>
          </div>
        );
      },
    },
  ];

  const isSuspendingTarget = Boolean(confirmUser?.isActive);

  return (
    <div className="space-y-6">
      <PageHeader
        title={isRecruiterView ? 'Recruiter Governance' : 'User Management'}
        subtitle={
          isRecruiterView
            ? 'Review recruiter accounts, suspend or activate access, and jump to job oversight.'
            : 'Manage student, recruiter, and admin account access across the platform.'
        }
        badge={
          <span className="rounded-full border border-[#292938] bg-[#181821] px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums text-[#C5C7D0]">
            {pagination.total ?? 0} total
          </span>
        }
      />

      <FilterToolbar
        search={{
          value: search,
          onChange: handleSearchChange,
          placeholder: 'Search name or email…',
          label: 'Search users by name or email',
        }}
        filters={[
          {
            key: 'role',
            label: 'Filter by role',
            value: roleFilter,
            onChange: handleRoleChange,
            options: [
              { value: '', label: 'All Roles' },
              { value: 'student', label: 'Student' },
              { value: 'recruiter', label: 'Recruiter' },
              { value: 'admin', label: 'Admin' },
            ],
          },
          {
            key: 'isActive',
            label: 'Filter by account status',
            value: isActiveFilter,
            onChange: handleIsActiveChange,
            options: [
              { value: '', label: 'All Statuses' },
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Suspended' },
            ],
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onClear={handleClearFilters}
      />

      {error && (
        <ErrorBanner
          message={error.message}
          onRetry={() => loadUsers(pagination.page)}
        />
      )}

      <DataTable
        columns={columns}
        data={users}
        isLoading={loading}
        emptyTitle="No users found"
        emptyDescription={
          hasActiveFilters
            ? 'No accounts match your current search or filter criteria.'
            : 'No user accounts are registered yet.'
        }
        pagination={{
          ...pagination,
          onPageChange: (p) => loadUsers(p),
        }}
      />

      <ConfirmationDialog
        open={Boolean(confirmUser)}
        variant={isSuspendingTarget ? 'danger' : 'primary'}
        title={isSuspendingTarget ? 'Suspend User Account' : 'Activate User Account'}
        description={
          confirmUser ? (
            <span className="block space-y-3">
              <span className="block">
                {isSuspendingTarget
                  ? 'Suspending this account will immediately invalidate active sessions for '
                  : 'Re-activating this account will restore portal access for '}
                <strong className="text-white">{confirmUser.fullName}</strong> (
                <span className="font-mono text-xs">{confirmUser.email}</span>).
              </span>
              <span className="block">
                <label
                  htmlFor="user-status-reason"
                  className="mb-1 block text-xs font-medium text-[#C5C7D0]"
                >
                  Audit Reason (optional)
                </label>
                <textarea
                  id="user-status-reason"
                  rows={2}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Optional audit reason (recorded in AuditLog)..."
                  className="w-full rounded-md border border-[#292938] bg-[#0B0B10] px-3 py-2 text-xs text-[#F4F4F8] placeholder:text-[#8E92A4] focus-visible:border-[#8275FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                />
              </span>
              <span className="block text-xs text-[#8E92A4]">
                This action is logged to the immutable placement audit trail.
              </span>
            </span>
          ) : (
            ''
          )
        }
        confirmLabel={isSuspendingTarget ? 'Confirm Suspend' : 'Confirm Activate'}
        isLoading={updating}
        error={dialogError}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => {
          if (!updating) {
            setConfirmUser(null);
            setDialogError(null);
          }
        }}
      />
    </div>
  );
}
