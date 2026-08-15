import { CenteredLoader } from "@/components/ui/loading-spinner";

export default function LoadingPage() {
  return (
    <div className="flex items-center justify-center min-h-[80vh] w-full">
      <CenteredLoader
        fullScreen={true}
        label="Loading Lalgopal Essentials..."
        sublabel="Preparing catalog items, inventory balances, and POS transaction engine"
      />
    </div>
  );
}
