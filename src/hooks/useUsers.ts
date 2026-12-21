import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/constants/queryKeys";
import { createUser, deleteUser, getUsers, updateUser } from "@/services/userService";
import { UserInput } from "@/types/user";

export function useUsers() {
  const queryClient = useQueryClient();

  const { data, isPending, error, refetch } = useQuery({
    queryKey: QUERY_KEYS.users,
    queryFn: ({ signal }) => getUsers(signal),
  });

  function invalidateUsers() {
    return queryClient.invalidateQueries({
      queryKey: QUERY_KEYS.users,
    });
  }

  async function addUser(user: UserInput) {
    const newUser = await createUser(user);

    await invalidateUsers();

    return newUser;
  }

  const editUserMutation = useMutation({
    mutationFn: ({ id, user }: { id: number; user: UserInput }) => updateUser(id, user),
    onSuccess: () =>
      Promise.all([
        invalidateUsers(),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.settings }),
      ]),
  });

  const removeUserMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: invalidateUsers,
  });

  return {
    users: data ?? [],
    loading: isPending,
    error: error?.message ?? "",
    retry: () => refetch(),
    addUser,
    editUser: (id: number, user: UserInput) => editUserMutation.mutateAsync({ id, user }),
    removeUser: removeUserMutation.mutateAsync,
  };
}
