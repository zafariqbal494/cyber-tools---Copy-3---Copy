import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useToast } from '@/components/ui/use-toast';
import { 
  Users, Plus, Pencil, Trash2, ArrowLeft, Shield, 
  User, Loader2, CheckCircle2, XCircle, Filter
} from 'lucide-react';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';

interface User {
  id: number;
  email: string;
  role: string;
  created_at: string;
  last_login?: string;
}

const AdminUserManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [filter, setFilter] = useState('');
  const { toast } = useToast();
  
  // Form state
  const [userForm, setUserForm] = useState({
    email: '',
    password: '',
    role: 'user'
  });
  
  useEffect(() => {
    fetchUsers();
  }, []);
  
  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      
      // Fetch users
      const response = await axios.get('/api/admin/users', { withCredentials: true });
      
      if (response.data.success && Array.isArray(response.data.data)) {
        setUsers(response.data.data);
      } else {
        toast({
          title: "Warning",
          description: "Received unexpected data format from server",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error('Failed to fetch users:', error);
      
      // Provide more detailed error message based on error status
      let errorMessage = "Failed to load users. Please try again.";
      
      if (error.response) {
        // Request was made and server responded with an error status
        if (error.response.status === 403) {
          errorMessage = "You don't have permission to view user data";
        } else if (error.response.status === 401) {
          errorMessage = "Please log in again to access this section";
        } else if (error.response.status === 500) {
          errorMessage = "Server error occurred. Please contact administrator";
        }
        
        // Add the server's error message if available
        if (error.response.data && error.response.data.message) {
          errorMessage += `: ${error.response.data.message}`;
        }
      } else if (error.request) {
        // Request was made but no response received
        errorMessage = "No response from server. Please check your connection";
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleUserFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setUserForm({ ...userForm, [name]: value });
  };
  
  const resetUserForm = () => {
    setUserForm({
      email: '',
      password: '',
      role: 'user'
    });
  };
  
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await axios.post('/api/admin/users', userForm, {
        withCredentials: true
      });
      
      if (response.data.success) {
        toast({
          title: "Success",
          description: "User added successfully",
        });
        
        // Reset form and close modal
        resetUserForm();
        setShowAddUserModal(false);
        
        // Refresh user list
        fetchUsers();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to add user",
        variant: "destructive",
      });
    }
  };
  
  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentUser) return;
    
    try {
      // Only include password if it's not empty
      const updateData = {
        email: userForm.email,
        role: userForm.role,
        ...(userForm.password ? { password: userForm.password } : {})
      };
      
      const response = await axios.put(`/api/admin/users/${currentUser.id}`, updateData, {
        withCredentials: true
      });
      
      if (response.data.success) {
        toast({
          title: "Success",
          description: "User updated successfully",
        });
        
        // Reset form and close modal
        resetUserForm();
        setShowEditUserModal(false);
        setCurrentUser(null);
        
        // Refresh user list
        fetchUsers();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to update user",
        variant: "destructive",
      });
    }
  };
  
  const handleDeleteUser = async (userId: number) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }
    
    try {
      const response = await axios.delete(`/api/admin/users/${userId}`, {
        withCredentials: true
      });
      
      if (response.data.success) {
        toast({
          title: "Success",
          description: "User deleted successfully",
        });
        
        // Refresh user list
        fetchUsers();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to delete user",
        variant: "destructive",
      });
    }
  };
  
  const openEditUserModal = (user: User) => {
    setCurrentUser(user);
    setUserForm({
      email: user.email,
      password: '', // Don't populate password for security
      role: user.role
    });
    setShowEditUserModal(true);
  };
  
  // Filter users by email
  const filteredUsers = users ? users.filter(user => 
    user.email.toLowerCase().includes(filter.toLowerCase())
  ) : [];
  
  return (
    <div className="container mx-auto px-4 py-16 min-h-screen">
      <div className="mb-8">
        <Link to="/admin" className="text-neon-green flex items-center hover:underline">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Admin Panel
        </Link>
        
        <div className="flex justify-between items-center mt-4">
          <h1 className="text-2xl font-bold text-white flex items-center">
            <Users className="h-6 w-6 text-neon-green mr-2" />
            User Management
          </h1>
          
          <button
            onClick={() => {
              resetUserForm();
              setShowAddUserModal(true);
            }}
            className="btn-cyber flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" /> Add User
          </button>
        </div>
      </div>
      
      <div className="bg-cyber-dark border border-neon-green/20 rounded-lg overflow-hidden">
        <div className="p-4 flex justify-between items-center border-b border-neon-green/20">
          <h2 className="text-lg font-medium text-white">Users</h2>
          
          <div className="relative">
            <Filter className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Filter by email..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="pl-9 pr-3 py-2 bg-cyber-dark-light border border-gray-700 rounded-md text-white text-sm focus:outline-none focus:ring-2 focus:ring-neon-green"
            />
          </div>
        </div>
        
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 text-neon-green animate-spin" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-6 text-center text-gray-400">
            No users found. {filter && "Try a different filter."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Last Login</TableHead>
                  <TableHead className="w-24">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user, index) => (
                  <TableRow key={user.id}>
                    <TableCell>{index + 1}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${user.role === 'admin' ? 'bg-red-500/20 text-red-400' : 'bg-neon-green/20 text-neon-green'}`}>
                        {user.role === 'admin' ? (
                          <div className="flex items-center">
                            <Shield className="h-3 w-3 mr-1" />
                            Admin
                          </div>
                        ) : (
                          <div className="flex items-center">
                            <User className="h-3 w-3 mr-1" />
                            User
                          </div>
                        )}
                      </span>
                    </TableCell>
                    <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>{user.last_login ? new Date(user.last_login).toLocaleString() : 'Never'}</TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => openEditUserModal(user)}
                          className="text-yellow-400 hover:text-yellow-300"
                          title="Edit User"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteUser(user.id)}
                          className="text-red-500 hover:text-red-400"
                          title="Delete User"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
      
      {/* Add User Modal */}
      {showAddUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-cyber-dark border border-neon-green/40 rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center">
              <User className="h-5 w-5 mr-2 text-neon-green" />
              Add New User
            </h2>
            
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={userForm.email}
                  onChange={handleUserFormChange}
                  required
                  className="w-full bg-cyber-dark-light border border-gray-700 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-neon-green"
                />
              </div>
              
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-1">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  value={userForm.password}
                  onChange={handleUserFormChange}
                  required
                  className="w-full bg-cyber-dark-light border border-gray-700 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-neon-green"
                />
              </div>
              
              <div>
                <label htmlFor="role" className="block text-sm font-medium text-gray-300 mb-1">
                  Role
                </label>
                <select
                  id="role"
                  name="role"
                  value={userForm.role}
                  onChange={handleUserFormChange}
                  className="w-full bg-cyber-dark-light border border-gray-700 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-neon-green"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    resetUserForm();
                    setShowAddUserModal(false);
                  }}
                  className="px-4 py-2 border border-gray-600 rounded-md text-gray-300 hover:bg-gray-800 focus:outline-none"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neon-green border border-neon-green rounded-md text-cyber-dark font-medium hover:bg-neon-green/90 focus:outline-none"
                >
                  Add User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Edit User Modal */}
      {showEditUserModal && currentUser && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-cyber-dark border border-neon-green/40 rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center">
              <Pencil className="h-5 w-5 mr-2 text-neon-green" />
              Edit User: {currentUser.email}
            </h2>
            
            <form onSubmit={handleEditUser} className="space-y-4">
              <div>
                <label htmlFor="edit-email" className="block text-sm font-medium text-gray-300 mb-1">
                  Email
                </label>
                <input
                  id="edit-email"
                  name="email"
                  type="email"
                  value={userForm.email}
                  onChange={handleUserFormChange}
                  required
                  className="w-full bg-cyber-dark-light border border-gray-700 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-neon-green"
                />
              </div>
              
              <div>
                <label htmlFor="edit-password" className="block text-sm font-medium text-gray-300 mb-1">
                  New Password (leave empty to keep current)
                </label>
                <input
                  id="edit-password"
                  name="password"
                  type="password"
                  value={userForm.password}
                  onChange={handleUserFormChange}
                  className="w-full bg-cyber-dark-light border border-gray-700 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-neon-green"
                />
              </div>
              
              <div>
                <label htmlFor="edit-role" className="block text-sm font-medium text-gray-300 mb-1">
                  Role
                </label>
                <select
                  id="edit-role"
                  name="role"
                  value={userForm.role}
                  onChange={handleUserFormChange}
                  className="w-full bg-cyber-dark-light border border-gray-700 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-neon-green"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    resetUserForm();
                    setShowEditUserModal(false);
                    setCurrentUser(null);
                  }}
                  className="px-4 py-2 border border-gray-600 rounded-md text-gray-300 hover:bg-gray-800 focus:outline-none"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neon-green border border-neon-green rounded-md text-cyber-dark font-medium hover:bg-neon-green/90 focus:outline-none flex items-center"
                >
                  <Pencil className="h-4 w-4 mr-2" />
                  Update User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUserManagement; 