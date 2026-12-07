import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createEmployeeBankApi,
  createEmployeeEducationApi,
  createEmployeeWorkHistoryApi,
  getEmployeeBankApi,
  getEmployeeDetailsApi,
  getEmployeeEducationApi,
  getEmployeeWorkHistoryApi,
  updateEmployeeApi,
  updateEmployeeBankApi,
  updateEmployeeEducationApi,
  updateEmployeeWorkHistoryApi,
} from '@/features/employees/api/employees.api';
import {
  deleteEmployeeDocumentApi,
  getEmployeeDocumentsApi,
  uploadEmployeeDocumentApi,
  verifyEmployeeDocumentApi,
} from '@/features/employees/api/documents.api';
import { queryKeys } from '@/shared/lib/queryKeys';

export function useEmployeeDetails(employeeId, enabled = true) {
  return useQuery({
    queryKey: queryKeys.employees.detail(employeeId),
    queryFn: () => getEmployeeDetailsApi(employeeId),
    enabled: Boolean(employeeId) && enabled,
  });
}

export function useUpdateEmployee(employeeId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateEmployeeApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.employees.detail(employeeId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
}

export function useEmployeeBank(employeeId, enabled = true) {
  return useQuery({
    queryKey: queryKeys.employees.bank(employeeId),
    queryFn: () => getEmployeeBankApi(employeeId),
    enabled: Boolean(employeeId) && enabled,
    retry: (failureCount, err) => (err?.status === 404 ? false : failureCount < 1),
  });
}

export function useSaveBank(employeeId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ isEdit, payload }) =>
      isEdit ? updateEmployeeBankApi(payload) : createEmployeeBankApi(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.employees.bank(employeeId) });
    },
  });
}

export function useEmployeeEducation(employeeId, enabled = true) {
  return useQuery({
    queryKey: queryKeys.employees.education(employeeId),
    queryFn: () => getEmployeeEducationApi(employeeId),
    enabled: Boolean(employeeId) && enabled,
  });
}

export function useSaveEducation(employeeId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ isEdit, payload }) =>
      isEdit
        ? updateEmployeeEducationApi(payload)
        : createEmployeeEducationApi([payload]),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.employees.education(employeeId) });
    },
  });
}

export function useEmployeeWorkHistory(employeeId, enabled = true) {
  return useQuery({
    queryKey: queryKeys.employees.workHistory(employeeId),
    queryFn: () => getEmployeeWorkHistoryApi(employeeId),
    enabled: Boolean(employeeId) && enabled,
  });
}

export function useSaveWorkHistory(employeeId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ isEdit, payload }) =>
      isEdit
        ? updateEmployeeWorkHistoryApi(payload)
        : createEmployeeWorkHistoryApi([payload]),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.employees.workHistory(employeeId) });
    },
  });
}

export function useEmployeeDocuments(employeeId, enabled = true) {
  return useQuery({
    queryKey: queryKeys.employees.documents(employeeId),
    queryFn: () => getEmployeeDocumentsApi(employeeId),
    enabled: Boolean(employeeId) && enabled,
  });
}

export function useDocumentMutations(employeeId) {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.employees.documents(employeeId) });

  return {
    uploadMutation: useMutation({
      mutationFn: ({ file, documentType }) =>
        uploadEmployeeDocumentApi({ employeeId, file, documentType }),
      onSuccess: invalidate,
    }),
    deleteMutation: useMutation({
      mutationFn: (documentId) => deleteEmployeeDocumentApi({ employeeId, documentId }),
      onSuccess: invalidate,
    }),
    verifyMutation: useMutation({
      mutationFn: (documentId) => verifyEmployeeDocumentApi({ employeeId, documentId }),
      onSuccess: invalidate,
    }),
  };
}
