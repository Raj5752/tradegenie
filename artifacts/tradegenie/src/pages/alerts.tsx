import {
  useGetAlerts,
  useCreateAlert,
  useUpdateAlert,
  useDeleteAlert,
  getGetAlertsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Bell, BellOff, Plus, Trash2, X, TrendingUp, TrendingDown, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const alertSchema = z.object({
  symbol: z.string().min(1, "Symbol required").transform(v => v.toUpperCase()),
  condition: z.enum(["above", "below"], { required_error: "Condition required" }),
  targetPrice: z.coerce.number().positive("Must be positive"),
});
type AlertFormData = z.infer<typeof alertSchema>;

export default function Alerts() {
  const queryClient = useQueryClient();
  const { data: alerts, isLoading } = useGetAlerts({ query: { queryKey: getGetAlertsQueryKey() } });
  const createAlert = useCreateAlert();
  const updateAlert = useUpdateAlert();
  const deleteAlert = useDeleteAlert();
  const [showForm, setShowForm] = useState(false);

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<AlertFormData>({
    resolver: zodResolver(alertSchema),
    defaultValues: { symbol: "", condition: "above", targetPrice: 0 },
  });

  const conditionValue = watch("condition");

  function onSubmit(data: AlertFormData) {
    createAlert.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAlertsQueryKey() });
        reset();
        setShowForm(false);
      },
    });
  }

  function toggleAlert(id: number, isActive: boolean) {
    updateAlert.mutate({ id, data: { isActive: !isActive } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetAlertsQueryKey() }),
    });
  }

  function removeAlert(id: number) {
    deleteAlert.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetAlertsQueryKey() }),
    });
  }

  const activeAlerts = alerts?.filter(a => a.isActive && !a.triggeredAt) ?? [];
  const triggeredAlerts = alerts?.filter(a => a.triggeredAt) ?? [];
  const pausedAlerts = alerts?.filter(a => !a.isActive && !a.triggeredAt) ?? [];

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Price Alerts</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Get notified when prices hit your targets</p>
        </div>
        <Button
          data-testid="button-new-alert"
          onClick={() => setShowForm(!showForm)}
          size="sm"
          className="gap-1.5"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "New Alert"}
        </Button>
      </div>

      {/* Create alert form */}
      {showForm && (
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-4 text-sm">Create Price Alert</h3>
          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div className="space-y-1.5">
              <Label>Symbol</Label>
              <Input
                data-testid="input-alert-symbol"
                placeholder="RELIANCE.BSE"
                {...register("symbol")}
                className={cn(errors.symbol ? "border-destructive" : "", "uppercase")}
              />
              {errors.symbol && <p className="text-xs text-destructive">{errors.symbol.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Condition</Label>
              <Select value={conditionValue} onValueChange={(v) => setValue("condition", v as "above" | "below")}>
                <SelectTrigger data-testid="select-condition">
                  <SelectValue placeholder="Select condition" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="above">Price Above</SelectItem>
                  <SelectItem value="below">Price Below</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Target Price (₹)</Label>
              <Input
                data-testid="input-alert-price"
                type="number"
                step="0.01"
                placeholder="2500.00"
                {...register("targetPrice")}
                className={errors.targetPrice ? "border-destructive" : ""}
              />
              {errors.targetPrice && <p className="text-xs text-destructive">{errors.targetPrice.message}</p>}
            </div>
            <Button
              type="submit"
              data-testid="button-create-alert"
              disabled={createAlert.isPending}
              className="h-9"
            >
              {createAlert.isPending ? "Creating..." : "Create Alert"}
            </Button>
          </form>
        </div>
      )}

      {/* Alerts list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-card border border-card-border rounded-xl p-4">
              <Skeleton className="h-5 w-48 mb-2" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </div>
      ) : !alerts?.length ? (
        <div className="bg-card border border-card-border rounded-xl flex flex-col items-center justify-center py-16 text-center">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
            <Bell className="w-6 h-6 text-muted-foreground" />
          </div>
          <h3 className="text-sm font-medium text-foreground">No alerts yet</h3>
          <p className="text-xs text-muted-foreground mt-1">Create your first price alert above</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Active */}
          {activeAlerts.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 px-1">
                <Bell className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Active ({activeAlerts.length})</span>
              </div>
              <div className="bg-card border border-card-border rounded-xl divide-y divide-border">
                {activeAlerts.map((alert) => (
                  <AlertRow key={alert.id} alert={alert} onToggle={toggleAlert} onDelete={removeAlert} />
                ))}
              </div>
            </div>
          )}

          {/* Triggered */}
          {triggeredAlerts.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 px-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-yellow-500" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Triggered ({triggeredAlerts.length})</span>
              </div>
              <div className="bg-card border border-card-border rounded-xl divide-y divide-border">
                {triggeredAlerts.map((alert) => (
                  <AlertRow key={alert.id} alert={alert} onToggle={toggleAlert} onDelete={removeAlert} />
                ))}
              </div>
            </div>
          )}

          {/* Paused */}
          {pausedAlerts.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 px-1">
                <BellOff className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Paused ({pausedAlerts.length})</span>
              </div>
              <div className="bg-card border border-card-border rounded-xl divide-y divide-border opacity-60">
                {pausedAlerts.map((alert) => (
                  <AlertRow key={alert.id} alert={alert} onToggle={toggleAlert} onDelete={removeAlert} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function AlertRow({
  alert,
  onToggle,
  onDelete,
}: {
  alert: { id: number; symbol: string; condition: string; targetPrice: number; isActive: boolean; triggeredAt?: string | null; createdAt: string };
  onToggle: (id: number, isActive: boolean) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <div
      data-testid={`alert-row-${alert.id}`}
      className="flex items-center justify-between px-4 py-3"
    >
      <div className="flex items-center gap-3">
        <div className={cn(
          "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
          alert.triggeredAt ? "bg-yellow-500/10" : alert.isActive ? "bg-primary/10" : "bg-muted"
        )}>
          {alert.condition === "above"
            ? <TrendingUp className={cn("w-4 h-4", alert.triggeredAt ? "text-yellow-500" : alert.isActive ? "text-primary" : "text-muted-foreground")} />
            : <TrendingDown className={cn("w-4 h-4", alert.triggeredAt ? "text-yellow-500" : alert.isActive ? "text-primary" : "text-muted-foreground")} />
          }
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-sm font-mono">{alert.symbol}</span>
            <span className="text-xs text-muted-foreground">{alert.condition} ₹{alert.targetPrice.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {alert.triggeredAt
              ? `Triggered ${new Date(alert.triggeredAt).toLocaleDateString()}`
              : `Created ${new Date(alert.createdAt).toLocaleDateString()}`}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {!alert.triggeredAt && (
          <button
            data-testid={`button-toggle-alert-${alert.id}`}
            onClick={() => onToggle(alert.id, alert.isActive)}
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            {alert.isActive ? <BellOff className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
          </button>
        )}
        <button
          data-testid={`button-delete-alert-${alert.id}`}
          onClick={() => onDelete(alert.id)}
          className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
