export interface WorkspaceOrderSyncPayload {
  readonly orderNumber: string;
  readonly customerName: string;
  readonly totalAmount: number;
  readonly shippingCost: number;
  readonly courierCode: string;
  readonly itemsSummary: string;
  readonly paidAtIso: string;
}

export interface WorkspaceProductSyncPayload {
  readonly productCode: string;
  readonly name: string;
  readonly brand: string;
  readonly basePrice: number;
  readonly promoPrice: number | null;
  readonly variantsSummary: string;
  readonly imageCount: number;
}

type WorkspaceEvent = "ORDER_PAID" | "PRODUCT_CREATED";

/**
 * OOP Client for asynchronous Google Workspace (Sheets/Drive/Gmail) sync via n8n webhook.
 */
export class GoogleWorkspaceClient {
  constructor(
    private readonly webhookUrl = process.env.N8N_WEBHOOK_URL ?? "",
    private readonly sheetId = process.env.GOOGLE_SHEETS_ID ?? "",
    private readonly driveFolderId = process.env.GOOGLE_DRIVE_FOLDER_ID ?? ""
  ) {}

  async dispatch(
    event: WorkspaceEvent,
    payload: WorkspaceOrderSyncPayload | WorkspaceProductSyncPayload
  ): Promise<{ readonly queued: boolean }> {
    if (!this.webhookUrl) {
      return { queued: false };
    }

    const response = await fetch(this.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event,
        sheetId: this.sheetId,
        driveFolderId: this.driveFolderId,
        timestamp: new Date().toISOString(),
        data: payload,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`Google Workspace webhook failed with status ${response.status}`);
    }

    return { queued: true };
  }

  syncPaidOrder(payload: WorkspaceOrderSyncPayload) {
    return this.dispatch("ORDER_PAID", payload);
  }

  syncNewProduct(payload: WorkspaceProductSyncPayload) {
    return this.dispatch("PRODUCT_CREATED", payload);
  }
}

const defaultWorkspaceClient = new GoogleWorkspaceClient();

export const syncPaidOrderToWorkspace = (payload: WorkspaceOrderSyncPayload) =>
  defaultWorkspaceClient.syncPaidOrder(payload);

export const syncNewProductToWorkspace = (payload: WorkspaceProductSyncPayload) =>
  defaultWorkspaceClient.syncNewProduct(payload);
