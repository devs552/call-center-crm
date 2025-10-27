"use client"

import { useState, useEffect, useCallback } from "react"
import { signOut } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Users, 
  Phone, 
  CheckCircle, 
  Clock, 
  LogOut, 
  TrendingUp,
  Calendar,
  Bell,
  Search,
  Filter,
  MoreVertical
} from "lucide-react"
import { useRouter } from "next/navigation"
import { EmployeeManagement } from "./employee-management"
import { TaskManagement } from "./task-management"

interface Profile {
  _id?: string
  id?: string
  email: string
  full_name: string
  fullName?: string
  name?: string
  role: string
  created_at: string
  // optional properties used in the dashboard logic
  lastLogin?: string | number | Date
  isOnline?: boolean
  isActive?: boolean
}

interface Task {
  _id: string
  id?: string
  Pack?: string
  region?: string
  landline?: string
  mobile?: string
  contact?: string | number
  name?: string
  title?: string
  description?: string
  phone_number?: string
  customer_name?: string
  priority?: string
  status?: string
  assignedTo?: any
  assigned_to?: string
  created_by?: string
  created_at?: string
  taskCreationTime?: string | number | Date
  notes?: string
  assignee_name?: string
}

interface AdminDashboardProps {
  user: any
  profile: Profile
}


export function AdminDashboard({ user, profile }: AdminDashboardProps) {
  const [employees, setEmployees] = useState<Profile[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [allTasks, setAllTasks] = useState<Task[]>([])
  const [currentPage, setCurrentPage] = useState<number>(1)
  const PAGE_SIZE = 10

 const [empChange, setEmpChange] = useState(false)
  const [stats, setStats] = useState({
    totalEmployees: 0,
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  const fetchEmployees = async () => {
    try {
      const res = await fetch("/api/users", { cache: "no-store" })
      if (!res.ok) throw new Error("Failed to fetch users")

      const result = await res.json()
      console.log("users here", result)

      const newusers = result.users || []
      // only show users with role "employee" and who are active
      const filtered = (newusers || []).filter((u: any) => {
        const role = (u.role || "").toString().toLowerCase()
        const isActive = typeof u.isActive === "boolean" ? u.isActive : true
        return role === "employee" && isActive
      })
      setEmployees(filtered)
    } catch (error) {
      console.error("Error fetching employees:", error)
    }
  }

 const fetchDashboardData = useCallback(async () => {
  localStorage.setItem("email", profile.email);
  try {
    // Fetch tasks from backend
    const taskRes = await fetch("/api/tasks", { cache: "no-store" });
    const taskData = await taskRes.json();
    const TaskLength = taskData.tasks || taskData || []; // full list
    let taskList = TaskLength.slice() // copy full list

    // ✅ Sort by creation time (latest first) and keep only last 10
    taskList = taskList
      .sort(
        (a: any, b: any) =>
          new Date(b.taskCreationTime).getTime() -
          new Date(a.taskCreationTime).getTime()
      )
      .slice(0, 10);

    // Fetch employees from backend
    const userRes = await fetch("/api/users", { cache: "no-store" });
    const userData = await userRes.json();
    const employeeListRaw = userData.users || userData || [];
    const employeeList = (employeeListRaw || []).filter((u: any) => {
      const role = (u.role || "").toString().toLowerCase()
      const isActive = typeof u.isActive === "boolean" ? u.isActive : true
      return role === "employee" && isActive
    });
 
    setTasks(taskList);
    setAllTasks(TaskLength);
    setEmployees(employeeList);
    // reset to first page when employee list changes
    setCurrentPage(1);
 
    setStats({
      totalEmployees: employeeList.length,
      totalTasks: TaskLength.length,
      completedTasks: TaskLength.filter((t: any) => t.status === "completed").length,
      inProgressTasks: TaskLength.filter((t: any) => t.status === "in-progress").length,
    });
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
  } finally {
    setIsLoading(false);
  }
}, [profile.email]);

// keep currentPage valid when employees length changes
useEffect(() => {
  const totalPages = Math.max(1, Math.ceil(employees.length / PAGE_SIZE))
  if (currentPage > totalPages) setCurrentPage(totalPages)
}, [employees.length, currentPage])

  useEffect(() => {
    if(empChange === false){
    fetchEmployees()
    fetchDashboardData()
    }
    if(empChange)setEmpChange(false)  
  }, [empChange])

  const handleSignOut = useCallback(async () => {
    signOut()
    router.push("/auth/login")
  }, [router])

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-700 border-red-200'
      case 'medium':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200'
      case 'low':
        return 'bg-green-100 text-green-700 border-green-200'
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'in_progress':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'pending':
        return 'bg-orange-100 text-orange-800 border-orange-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  if (isLoading) {
    return (
     <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
  <div className="text-center">
    {/* Enhanced animated spinner */}
    <div className="relative mb-8">
      <div className="w-16 h-16 border-4 border-indigo-200 rounded-full animate-spin border-t-indigo-600 mx-auto"></div>
      <div className="w-12 h-12 border-4 border-purple-200 rounded-full animate-spin border-t-purple-600 absolute top-2 left-1/2 transform -translate-x-1/2 animate-reverse-spin"></div>
    </div>
    
    {/* Enhanced loading text with animations */}
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold text-gray-800 animate-pulse">
        Loading Dashboard
      </h2>
      <div className="flex justify-center space-x-1">
        <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce"></div>
        <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
        <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
      </div>
      <p className="text-slate-600 font-medium animate-fade-in">
        Loading your dashboard...
      </p>
    </div>
  </div>
  
  <style jsx>{`
    @keyframes reverse-spin {
      from {
        transform: rotate(360deg);
      }
      to {
        transform: rotate(0deg);
      }
    }
    .animate-reverse-spin {
      animation: reverse-spin 1s linear infinite;
    }
    @keyframes fade-in {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
    .animate-fade-in {
      animation: fade-in 2s ease-in-out infinite alternate;
    }
  `}</style>
</div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Enhanced Header */}
      <header className="bg-white bg-opacity-80 backdrop-blur-lg border-b border-slate-200 shadow-sm sticky top-0 z-50">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="h-10 w-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-lg">VS</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Voice Studio CRM
                </h1>
                <p className="text-slate-600 text-sm">Administrator Dashboard</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* <Button variant="ghost" size="sm" className="relative">
                <Bell className="h-4 w-4" />
                <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full text-xs flex items-center justify-center text-white">
                  3
                </span>
              </Button>
               */}
              <div className="flex items-center space-x-3 bg-slate-100 rounded-xl px-4 py-2">
                <div className="text-right">
                  <p className="font-medium text-slate-900 text-sm">{profile.full_name}</p>
                  <p className="text-xs text-slate-600">{profile.email}</p>
                </div>
                <div className="h-8 w-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                  {profile.full_name?.charAt(0)?.toUpperCase()}
                </div>
              </div>
              
              <Button 
                variant="outline" 
                onClick={handleSignOut} 
                className="flex items-center gap-2 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6 max-w-7xl mx-auto">
        {/* Enhanced Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium opacity-90">Total Employees</CardTitle>
              <div className="h-8 w-8  bg-opacity-20 rounded-lg flex items-center justify-center">
                <Users className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalEmployees}</div>
              <p className="text-xs opacity-75 flex items-center mt-2">
                <TrendingUp className="h-3 w-3 mr-1" />
                All employees
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium opacity-90">Total Tasks</CardTitle>
              <div className="h-8 w-8  bg-opacity-20 rounded-lg flex items-center justify-center">
                <Phone className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalTasks}</div>
              <p className="text-xs opacity-75 flex items-center mt-2">
                <Calendar className="h-3 w-3 mr-1" />
                Tasks
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium opacity-90">In Progress</CardTitle>
              <div className="h-8 w-8  bg-opacity-20 rounded-lg flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.inProgressTasks}</div>
              <p className="text-xs opacity-75 flex items-center mt-2">
                <Clock className="h-3 w-3 mr-1" />
                Active now
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium opacity-90">Completed</CardTitle>
              <div className="h-8 w-8  bg-opacity-20 rounded-lg flex items-center justify-center">
                <CheckCircle className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.completedTasks}</div>
              <p className="text-xs opacity-75 flex items-center mt-2">
                <CheckCircle className="h-3 w-3 mr-1" />
               Done
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Tabs */}
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-white shadow-sm border border-slate-200 rounded-xl p-1 h-12">
            <TabsTrigger 
              value="dashboard" 
              className="rounded-lg font-medium data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-500 data-[state=active]:text-white transition-all duration-200"
            >
              Dashboard
            </TabsTrigger>
            <TabsTrigger 
              value="employees"
              className="rounded-lg font-medium data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-500 data-[state=active]:text-white transition-all duration-200"
            >
              Manage Employees
            </TabsTrigger>
            <TabsTrigger 
              value="tasks"
              className="rounded-lg font-medium data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-500 data-[state=active]:text-white transition-all duration-200"
            >
              Manage Tasks
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            {/* Enhanced Recent Tasks Card */}
            <Card className="bg-white bg-opacity-80 backdrop-blur-sm shadow-xl border-0 rounded-2xl overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-slate-50 to-blue-50 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-semibold text-slate-800">Employee Task Report</CardTitle>
                  {/* <div className="flex items-center space-x-2">
                    <Button variant="ghost" size="sm">
                      <Search className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Filter className="h-4 w-4" />
                    </Button>
                  </div> */}
                </div>
              </CardHeader>
              <CardContent className="p-0">
              {/* Employee updates: show per-employee counts for in-progress, completed, cancelled */}
              <div className="divide-y divide-slate-100">
                {employees.length === 0 ? (
                  <div className="p-6 text-sm text-slate-500">No employees found</div>
                ) : (
                  // paginate employees
                  employees
                    ?.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
                    .map((emp) => {
                      // helper to safely extract assigned id as string
                      const getAssignedId = (t: Task) => {
                        if (!t || t.assignedTo == null) return null
                        if (typeof t.assignedTo === "object") return String(t.assignedTo._id ?? t.assignedTo)
                        return String(t.assignedTo)
                      }

                      const empIdStr = String(emp._id ?? emp.id ?? "")
                      // use full task list for accurate counts
                      const empTasks = allTasks.filter((t: Task) => getAssignedId(t) === empIdStr)

                      // normalize status (handle underscores / different spellings)
                      const normalize = (s?: string) =>
                        (s || "").toString().toLowerCase().replace(/_/g, "-")

                      const completedCount = empTasks.filter((t) => normalize(t.status) === "completed").length
                      const cancelledCount = empTasks.filter((t) => {
                        const s = normalize(t.status)
                        return s === "cancelled" || s === "canceled"
                      }).length

                      // in-progress = assigned to this employee and not completed/cancelled OR explicit in-progress
                      const inProgressCount = empTasks.filter((t) => {
                        const s = normalize(t.status)

                        if (s === "in-progress") return true
                        // if assignedTo exists and points to this employee, count as in-progress
                        return getAssignedId(t) === empIdStr
                      }).length

                      // determine online status: prefer explicit flag, else derive from lastLogin (online if within last 5 minutes)
                      const isOnline = (() => {
                        if (typeof (emp as any).isOnline === "boolean") return (emp as any).isOnline
                        if (emp.lastLogin) {
                          const last = new Date(emp.lastLogin).getTime()
                          return Date.now() - last < 5 * 60 * 1000 // 5 minutes
                        }
                        // fallback to isActive flag if present
                        return typeof (emp as any).isActive === "boolean" ? (emp as any).isActive : false
                      })()

                     return (
                       <div key={emp._id} className="p-6 hover:bg-slate-50 transition-colors duration-200 group flex items-center justify-between">
                          <div className="min-w-0">
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                <div className="h-10 w-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                                  {emp.full_name?.charAt(0)?.toUpperCase() || emp.fullName?.charAt(0)?.toUpperCase() || emp.name?.charAt(0)?.toUpperCase()}
                                </div>
                                <span
                                  title={isOnline ? "Online" : "Offline"}
                                  className={`absolute -bottom-0.5 -right-0.5 inline-block h-3 w-3 rounded-full ring-2 ring-white ${isOnline ? "bg-green-400" : "bg-gray-300"}`}
                                />
                              </div>
                              <div className="truncate">
                                <div className="font-semibold text-slate-900 truncate">
                                  {emp.full_name || emp.fullName || emp.name || "Unnamed"}
                                </div>
                                <div className="text-xs text-slate-500 truncate">{emp.email}</div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-800 border border-blue-100">
                              In-progress
                            </span>
                            <div className="text-lg font-bold text-slate-800 w-8 text-center">{inProgressCount}</div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-50 text-green-800 border border-green-100">
                              Completed
                            </span>
                            <div className="text-lg font-bold text-slate-800 w-8 text-center">{completedCount}</div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-50 text-red-800 border border-red-100">
                              Cancelled
                            </span>
                            <div className="text-lg font-bold text-slate-800 w-8 text-center">{cancelledCount}</div>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
              {/* Pagination controls */}
              {employees.length > PAGE_SIZE && (
                <div className="flex items-center justify-end gap-3 p-4 border-t bg-slate-50">
                  <div className="text-sm text-slate-600">
                    Showing {(currentPage - 1) * PAGE_SIZE + 1} - {Math.min(currentPage * PAGE_SIZE, employees.length)} of {employees.length}
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      className="px-3 py-1 rounded-md bg-white border text-sm disabled:opacity-50"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      Prev
                    </button>
                    {/* simple page buttons */}
                    {Array.from({ length: Math.ceil(employees.length / PAGE_SIZE) }).map((_, i) => {
                      const page = i + 1
                      return (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`px-3 py-1 rounded-md text-sm ${page === currentPage ? "bg-blue-600 text-white" : "bg-white border"}`}
                        >
                          {page}
                        </button>
                      )
                    })}
                    <button
                      className="px-3 py-1 rounded-md bg-white border text-sm disabled:opacity-50"
                      onClick={() => setCurrentPage((p) => Math.min(Math.ceil(employees.length / PAGE_SIZE), p + 1))}
                      disabled={currentPage === Math.ceil(employees.length / PAGE_SIZE)}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
             </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="employees">
            <div className="bg-white bg-opacity-80 backdrop-blur-sm rounded-2xl shadow-xl border-0 overflow-hidden">
              <EmployeeManagement setempChange={setEmpChange} />
            </div>
          </TabsContent>

          <TabsContent value="tasks">
            <div className="bg-white bg-opacity-80 backdrop-blur-sm rounded-2xl shadow-xl border-0 overflow-hidden">
              <TaskManagement  setempChange={setEmpChange}/>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}