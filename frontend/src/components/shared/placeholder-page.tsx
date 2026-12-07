import { Construction } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

/** Page structure sans fonctionnalité métier, en attendant les étapes du roadmap. */
export function PlaceholderPage({
  title,
  description,
  step,
}: {
  title: string;
  description: string;
  step: string;
}) {
  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">{title}</h1>
        <Badge tone="info">{step}</Badge>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-3 py-10">
        <Construction className="h-8 w-8 text-slate-400" />
        <p className="text-sm text-slate-600 dark:text-slate-300">{description}</p>
      </CardContent>
    </Card>
  );
}
