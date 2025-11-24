
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Loader2, Shield, User, ChevronsRight, Search } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { getAllUsersAction, updateUserRoleAction } from '@/app/actions';
import type { User as UserType } from '@/services/user-service';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from './ui/badge';
import { useAuth } from '@/hooks/use-auth';

type Role = 'customer' | 'manager' | 'admin' | 'delivery_staff';

const ROLES: Role[] = ['customer', 'manager', 'admin', 'delivery_staff'];

function RoleBadge({ role }: { role: Role }) {
    const roleClasses = {
        'admin': 'bg-red-100 text-red-800 border-red-300',
        'manager': 'bg-purple-100 text-purple-800 border-purple-300',
        'customer': 'bg-blue-100 text-blue-800 border-blue-300',
        'delivery_staff': 'bg-teal-100 text-teal-800 border-teal-300',
    };
    return <Badge className={`capitalize ${roleClasses[role]}`}>{role.replace('_', ' ')}</Badge>;
}

function RoleUpdater({ user, onUpdate }: { user: UserType, onUpdate: () => void }) {
    const { user: currentUser } = useAuth();
    const { toast } = useToast();
    const [isUpdating, setIsUpdating] = useState(false);

    const handleRoleChange = async (newRole: Role) => {
        if (user.role === newRole) return;
        
        setIsUpdating(true);
        const result = await updateUserRoleAction(user._id, newRole);
        if (result.success) {
            toast({ 
                title: 'User Role Updated', 
                description: `${user.name}'s role has been changed to "${newRole}".`,
            });
            onUpdate();
        } else {
            toast({ variant: 'destructive', title: 'Update Failed', description: result.error });
        }
        setIsUpdating(false);
    };
    
    // An admin cannot change their own role or another admin's role
    if (user._id === currentUser?._id || user.role === 'admin') {
      return <RoleBadge role={user.role} />;
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="flex items-center gap-2" disabled={isUpdating}>
                    {isUpdating ? <Loader2 className="h-4 w-4 animate-spin"/> : <RoleBadge role={user.role} />}
                    <ChevronsRight className="h-4 w-4 text-muted-foreground" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {ROLES.filter(r => r !== 'admin').map(role => (
                    <DropdownMenuItem 
                        key={role} 
                        onSelect={() => handleRoleChange(role)}
                        disabled={role === user.role}
                        className="capitalize"
                    >
                        {role.replace('_', ' ')}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}


export default function UserManager() {
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const fetchUsers = async () => {
    setLoading(true);
    const fetchedUsers = await getAllUsersAction();
    setUsers(fetchedUsers as UserType[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const nameMatch = user.name.toLowerCase().includes(searchTerm.toLowerCase());
      const roleMatch = roleFilter === 'all' || user.role === roleFilter;
      return nameMatch && roleMatch;
    });
  }, [users, searchTerm, roleFilter]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>User Management</CardTitle>
          <CardDescription>Manage user accounts and roles.</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center items-center p-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>User Management</CardTitle>
        <CardDescription>
            Showing {filteredUsers.length} of {users.length} user(s). Assign roles and manage user access.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-grow">
                <Input
                    type="search"
                    placeholder="Search by name..."
                    className="pl-10 h-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            </div>
             <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    {ROLES.map(role => (
                        <SelectItem key={role} value={role} className="capitalize">{role.replace('_', ' ')}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Member Since</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length > 0 ? filteredUsers.map(user => (
              <TableRow key={user._id}>
                <TableCell className="font-medium">{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <RoleUpdater user={user} onUpdate={fetchUsers} />
                </TableCell>
                <TableCell>{new Date(user.createdAt!).toLocaleDateString()}</TableCell>
              </TableRow>
            )) : (
                 <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                        No users found matching your criteria.
                    </TableCell>
                </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
