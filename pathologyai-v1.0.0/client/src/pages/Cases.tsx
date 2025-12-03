import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  FolderOpen,
  Plus,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  Loader2,
  Eye,
  Image,
  AlertCircle,
  ArrowUpDown,
} from "lucide-react";
import type { Case } from "@shared/schema";
import { SPECIMEN_TYPES } from "@shared/schema";

const newCaseSchema = z.object({
  patientId: z.string().optional(),
  patientName: z.string().optional(),
  accessionNumber: z.string().optional(),
  specimenType: z.string().min(1, "Please select a specimen type"),
  clinicalHistory: z.string().optional(),
  priority: z.string().default("normal"),
});

type NewCaseForm = z.infer<typeof newCaseSchema>;

function CaseStatusBadge({ status }: { status: string }) {
  const config: Record<string, { variant: "default" | "secondary" | "outline" | "destructive"; icon: React.ElementType; label: string }> = {
    pending: { variant: "secondary", icon: Clock, label: "Pending" },
    in_progress: { variant: "outline", icon: Loader2, label: "In Progress" },
    completed: { variant: "default", icon: CheckCircle2, label: "Completed" },
    reviewed: { variant: "default", icon: CheckCircle2, label: "Reviewed" },
  };

  const { variant, icon: Icon, label } = config[status] || config.pending;

  return (
    <Badge variant={variant} className="gap-1">
      <Icon className="h-3 w-3" />
      {label}
    </Badge>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const variants: Record<string, "default" | "secondary" | "destructive"> = {
    normal: "secondary",
    urgent: "default",
    stat: "destructive",
  };

  return (
    <Badge variant={variants[priority] || "secondary"}>
      {priority.toUpperCase()}
    </Badge>
  );
}

export default function Cases() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [specimenFilter, setSpecimenFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<NewCaseForm>({
    resolver: zodResolver(newCaseSchema),
    defaultValues: {
      patientId: "",
      patientName: "",
      accessionNumber: "",
      specimenType: "",
      clinicalHistory: "",
      priority: "normal",
    },
  });

  const { data: cases, isLoading } = useQuery<Case[]>({
    queryKey: ["/api/cases"],
  });

  const createCaseMutation = useMutation({
    mutationFn: async (data: NewCaseForm) => {
      const res = await apiRequest("POST", "/api/cases", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      setDialogOpen(false);
      form.reset();
      toast({
        title: "Case Created",
        description: "New case has been created successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create case",
        variant: "destructive",
      });
    },
  });

  const filteredCases = cases?.filter((c) => {
    const matchesSearch =
      !search ||
      c.patientName?.toLowerCase().includes(search.toLowerCase()) ||
      c.accessionNumber?.toLowerCase().includes(search.toLowerCase()) ||
      c.patientId?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    const matchesSpecimen = specimenFilter === "all" || c.specimenType === specimenFilter;

    return matchesSearch && matchesStatus && matchesSpecimen;
  });

  const onSubmit = (data: NewCaseForm) => {
    createCaseMutation.mutate(data);
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-cases-title">Cases</h1>
          <p className="text-muted-foreground">Manage your pathology cases</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-new-case">
              <Plus className="mr-2 h-4 w-4" />
              New Case
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Create New Case</DialogTitle>
              <DialogDescription>
                Enter the case details. You can add slides after creating the case.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="patientId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Patient ID</FormLabel>
                        <FormControl>
                          <Input placeholder="PAT-001" {...field} data-testid="input-patient-id" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="patientName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Patient Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John Doe" {...field} data-testid="input-patient-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="accessionNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Accession Number</FormLabel>
                      <FormControl>
                        <Input placeholder="ACC-2024-001" {...field} data-testid="input-accession" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="specimenType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Specimen Type *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-specimen-type">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {SPECIMEN_TYPES.map((type) => (
                              <SelectItem key={type.value} value={type.value}>
                                {type.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="priority"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Priority</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-priority">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                            <SelectItem value="stat">STAT</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="clinicalHistory"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Clinical History</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Relevant clinical information..."
                          className="resize-none"
                          {...field}
                          data-testid="input-clinical-history"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createCaseMutation.isPending}
                    data-testid="button-create-case"
                  >
                    {createCaseMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Create Case
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by patient name, ID, or accession..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search-cases"
              />
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px]" data-testid="filter-status">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="reviewed">Reviewed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={specimenFilter} onValueChange={setSpecimenFilter}>
                <SelectTrigger className="w-[180px]" data-testid="filter-specimen">
                  <SelectValue placeholder="Specimen" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Specimens</SelectItem>
                  {SPECIMEN_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-6 w-20" />
                </div>
              ))}
            </div>
          ) : filteredCases && filteredCases.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[200px]">
                      <Button variant="ghost" className="p-0 font-medium">
                        Patient
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                      </Button>
                    </TableHead>
                    <TableHead>Accession</TableHead>
                    <TableHead>Specimen</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCases.map((c) => (
                    <TableRow key={c.id} data-testid={`case-row-${c.id}`}>
                      <TableCell className="font-medium">
                        <div>
                          <p>{c.patientName || "—"}</p>
                          <p className="text-xs text-muted-foreground">{c.patientId || "—"}</p>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {c.accessionNumber || "—"}
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">
                          {SPECIMEN_TYPES.find((t) => t.value === c.specimenType)?.label || c.specimenType}
                        </span>
                      </TableCell>
                      <TableCell>
                        <CaseStatusBadge status={c.status || "pending"} />
                      </TableCell>
                      <TableCell>
                        <PriorityBadge priority={c.priority || "normal"} />
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Link href={`/cases/${c.id}`}>
                            <Button size="icon" variant="ghost" data-testid={`view-case-${c.id}`}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={`/upload?caseId=${c.id}`}>
                            <Button size="icon" variant="ghost" data-testid={`add-slide-${c.id}`}>
                              <Image className="h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <FolderOpen className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No cases found</h3>
              <p className="text-muted-foreground mb-4 max-w-sm">
                {search || statusFilter !== "all" || specimenFilter !== "all"
                  ? "Try adjusting your search or filters"
                  : "Create your first case to get started with pathology analysis"}
              </p>
              {!search && statusFilter === "all" && specimenFilter === "all" && (
                <Button onClick={() => setDialogOpen(true)} data-testid="button-create-first">
                  <Plus className="mr-2 h-4 w-4" />
                  Create First Case
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
