// pages/api/asset-instances/return.ts
import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient, AssetStatus } from '@prisma/client';

const prisma = new PrismaClient();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { instanceId, notes } = req.body;

  if (!instanceId) {
    return res.status(400).json({ message: 'instanceId is required' });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. Знаходимо актив
      const asset = await tx.assetInstance.findUnique({
        where: { id: Number(instanceId) },
      });

      if (!asset) throw new Error('Asset not found');
      if (asset.status !== AssetStatus.issued) throw new Error('Asset is not currently issued');

      const employeeId = asset.current_employee_id;

      // 2. Оновлюємо AssetInstance
      const updatedAsset = await tx.assetInstance.update({
        where: { id: asset.id },
        data: {
          status: AssetStatus.on_stock,
          current_employee_id: null,
          notes: notes ? (asset.notes ? `${asset.notes}\n[Повернення]: ${notes}` : `[Повернення]: ${notes}`) : asset.notes,
        },
      });

      // 3. Закриваємо запис в історії призначень
      if (employeeId) {
        await tx.assetAssignmentHistory.updateMany({
          where: {
            asset_instance_id: asset.id,
            employee_id: employeeId,
            return_date: null,
          },
          data: {
            return_date: new Date(),
          },
        });
      }

      return updatedAsset;
    });

    res.status(200).json({ message: 'Asset successfully returned to stock', asset: result });
  } catch (error: any) {
    console.error('Failed to return asset:', error);
    res.status(500).json({ message: error.message || 'Internal Server Error' });
  } finally {
    await prisma.$disconnect();
  }
}
