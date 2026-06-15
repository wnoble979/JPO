import type { RevenueTransaction } from '@/types'

// Revenue split formula:
// agencyCost = grossAmount * 0.03
// netAmount = grossAmount - agencyCost
// landownerShare = netAmount * 0.60
// graShare = netAmount * 0.25
// platformFee = netAmount * 0.15

function calcSplit(gross: number) {
  const agencyCost = Math.round(gross * 0.03 * 100) / 100
  const net = Math.round((gross - agencyCost) * 100) / 100
  const landownerShare = Math.round(net * 0.60 * 100) / 100
  const graShare = Math.round(net * 0.25 * 100) / 100
  const platformFee = Math.round(net * 0.15 * 100) / 100
  return { agencyCost, netAmount: net, landownerShare, graShare, platformFee }
}

export const mockRevenue: RevenueTransaction[] = [
  (() => {
    const g = 85000; const s = calcSplit(g)
    return {
      id: 'TXN-012345678901', goldbodSaleId: 'GBD-A1B2C3D4', licenseNumber: 'MRL-0042',
      grossAmount: g, ...s, momoReference: 'MOMO-4521873690', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-4521873690', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-4521873691', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-4521873692', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-25T09:00:00Z',
    }
  })(),
  (() => {
    const g = 120000; const s = calcSplit(g)
    return {
      id: 'TXN-023456789012', goldbodSaleId: 'GBD-B2C3D4E5', licenseNumber: 'MRL-0089',
      grossAmount: g, ...s, momoReference: 'MOMO-5632984701', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-5632984701', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-5632984702', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-5632984703', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-24T14:30:00Z',
    }
  })(),
  (() => {
    const g = 47500; const s = calcSplit(g)
    return {
      id: 'TXN-034567890123', goldbodSaleId: 'GBD-C3D4E5F6', licenseNumber: 'MRL-0051',
      grossAmount: g, ...s, momoReference: 'MOMO-6743095812', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-6743095812', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-6743095813', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-6743095814', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-23T11:15:00Z',
    }
  })(),
  (() => {
    const g = 93000; const s = calcSplit(g)
    return {
      id: 'TXN-045678901234', goldbodSaleId: 'GBD-D4E5F6G7', licenseNumber: 'MRL-0078',
      grossAmount: g, ...s, momoReference: 'MOMO-7854106923', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-7854106923', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-7854106924', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-7854106925', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-22T08:45:00Z',
    }
  })(),
  (() => {
    const g = 62000; const s = calcSplit(g)
    return {
      id: 'TXN-056789012345', goldbodSaleId: 'GBD-E5F6G7H8', licenseNumber: 'MRL-0113',
      grossAmount: g, ...s, momoReference: 'MOMO-8965217034', transferStatus: 'PENDING' as const,
      landownerTransfer: { reference: 'MOMO-LO-8965217034', status: 'PENDING' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-8965217035', status: 'PENDING' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-8965217036', status: 'PENDING' as const, amount: s.platformFee },
      timestamp: '2024-04-21T16:00:00Z',
    }
  })(),
  (() => {
    const g = 150000; const s = calcSplit(g)
    return {
      id: 'TXN-067890123456', goldbodSaleId: 'GBD-F6G7H8I9', licenseNumber: 'MRL-0145',
      grossAmount: g, ...s, momoReference: 'MOMO-9076328145', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-9076328145', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-9076328146', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-9076328147', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-20T10:20:00Z',
    }
  })(),
  (() => {
    const g = 38000; const s = calcSplit(g)
    return {
      id: 'TXN-078901234567', goldbodSaleId: 'GBD-G7H8I9J0', licenseNumber: 'MRL-0162',
      grossAmount: g, ...s, momoReference: 'MOMO-0187439256', transferStatus: 'FAILED' as const,
      landownerTransfer: { reference: 'MOMO-LO-0187439256', status: 'FAILED' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-0187439257', status: 'FAILED' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-0187439258', status: 'FAILED' as const, amount: s.platformFee },
      timestamp: '2024-04-19T13:00:00Z',
    }
  })(),
  (() => {
    const g = 76500; const s = calcSplit(g)
    return {
      id: 'TXN-089012345678', goldbodSaleId: 'GBD-H8I9J0K1', licenseNumber: 'MRL-0177',
      grossAmount: g, ...s, momoReference: 'MOMO-1298540367', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-1298540367', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-1298540368', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-1298540369', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-18T09:30:00Z',
    }
  })(),
  (() => {
    const g = 54000; const s = calcSplit(g)
    return {
      id: 'TXN-090123456789', goldbodSaleId: 'GBD-I9J0K1L2', licenseNumber: 'MRL-0201',
      grossAmount: g, ...s, momoReference: 'MOMO-2309651478', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-2309651478', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-2309651479', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-2309651480', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-17T15:45:00Z',
    }
  })(),
  (() => {
    const g = 110000; const s = calcSplit(g)
    return {
      id: 'TXN-101234567890', goldbodSaleId: 'GBD-J0K1L2M3', licenseNumber: 'MRL-0215',
      grossAmount: g, ...s, momoReference: 'MOMO-3410762589', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-3410762589', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-3410762590', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-3410762591', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-16T11:00:00Z',
    }
  })(),
  (() => {
    const g = 29000; const s = calcSplit(g)
    return {
      id: 'TXN-112345678901', goldbodSaleId: 'GBD-K1L2M3N4', licenseNumber: 'MRL-0228',
      grossAmount: g, ...s, momoReference: 'MOMO-4521873691', transferStatus: 'PENDING' as const,
      landownerTransfer: { reference: 'MOMO-LO-4521873693', status: 'PENDING' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-4521873694', status: 'PENDING' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-4521873695', status: 'PENDING' as const, amount: s.platformFee },
      timestamp: '2024-04-15T08:00:00Z',
    }
  })(),
  (() => {
    const g = 67000; const s = calcSplit(g)
    return {
      id: 'TXN-123456789012', goldbodSaleId: 'GBD-L2M3N4O5', licenseNumber: 'MRL-0241',
      grossAmount: g, ...s, momoReference: 'MOMO-5632984704', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-5632984704', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-5632984705', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-5632984706', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-14T14:20:00Z',
    }
  })(),
  (() => {
    const g = 98500; const s = calcSplit(g)
    return {
      id: 'TXN-134567890123', goldbodSaleId: 'GBD-M3N4O5P6', licenseNumber: 'MRL-0255',
      grossAmount: g, ...s, momoReference: 'MOMO-6743095815', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-6743095815', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-6743095816', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-6743095817', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-13T10:10:00Z',
    }
  })(),
  (() => {
    const g = 5000; const s = calcSplit(g)
    return {
      id: 'TXN-145678901234', goldbodSaleId: 'GBD-N4O5P6Q7', licenseNumber: 'MRL-0270',
      grossAmount: g, ...s, momoReference: 'MOMO-7854106926', transferStatus: 'FAILED' as const,
      landownerTransfer: { reference: 'MOMO-LO-7854106926', status: 'FAILED' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-7854106927', status: 'FAILED' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-7854106928', status: 'FAILED' as const, amount: s.platformFee },
      timestamp: '2024-04-12T07:30:00Z',
    }
  })(),
  (() => {
    const g = 73000; const s = calcSplit(g)
    return {
      id: 'TXN-156789012345', goldbodSaleId: 'GBD-O5P6Q7R8', licenseNumber: 'MRL-0289',
      grossAmount: g, ...s, momoReference: 'MOMO-8965217037', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-8965217037', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-8965217038', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-8965217039', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-11T13:50:00Z',
    }
  })(),
  (() => {
    const g = 140000; const s = calcSplit(g)
    return {
      id: 'TXN-167890123456', goldbodSaleId: 'GBD-P6Q7R8S9', licenseNumber: 'MRL-0304',
      grossAmount: g, ...s, momoReference: 'MOMO-9076328148', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-9076328148', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-9076328149', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-9076328150', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-10T09:00:00Z',
    }
  })(),
  (() => {
    const g = 44000; const s = calcSplit(g)
    return {
      id: 'TXN-178901234567', goldbodSaleId: 'GBD-Q7R8S9T0', licenseNumber: 'MRL-0317',
      grossAmount: g, ...s, momoReference: 'MOMO-0187439259', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-0187439259', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-0187439260', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-0187439261', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-09T11:30:00Z',
    }
  })(),
  (() => {
    const g = 88000; const s = calcSplit(g)
    return {
      id: 'TXN-189012345678', goldbodSaleId: 'GBD-R8S9T0U1', licenseNumber: 'MRL-0332',
      grossAmount: g, ...s, momoReference: 'MOMO-1298540370', transferStatus: 'PENDING' as const,
      landownerTransfer: { reference: 'MOMO-LO-1298540370', status: 'PENDING' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-1298540371', status: 'PENDING' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-1298540372', status: 'PENDING' as const, amount: s.platformFee },
      timestamp: '2024-04-08T15:00:00Z',
    }
  })(),
  (() => {
    const g = 56000; const s = calcSplit(g)
    return {
      id: 'TXN-190123456789', goldbodSaleId: 'GBD-S9T0U1V2', licenseNumber: 'MRL-0345',
      grossAmount: g, ...s, momoReference: 'MOMO-2309651481', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-2309651481', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-2309651482', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-2309651483', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-07T08:45:00Z',
    }
  })(),
  (() => {
    const g = 102000; const s = calcSplit(g)
    return {
      id: 'TXN-201234567890', goldbodSaleId: 'GBD-T0U1V2W3', licenseNumber: 'MRL-0358',
      grossAmount: g, ...s, momoReference: 'MOMO-3410762592', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-3410762592', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-3410762593', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-3410762594', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-06T12:00:00Z',
    }
  })(),
  (() => {
    const g = 33000; const s = calcSplit(g)
    return {
      id: 'TXN-212345678901', goldbodSaleId: 'GBD-U1V2W3X4', licenseNumber: 'MRL-0371',
      grossAmount: g, ...s, momoReference: 'MOMO-4521873696', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-4521873696', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-4521873697', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-4521873698', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-05T10:30:00Z',
    }
  })(),
  (() => {
    const g = 79000; const s = calcSplit(g)
    return {
      id: 'TXN-223456789012', goldbodSaleId: 'GBD-V2W3X4Y5', licenseNumber: 'MRL-0384',
      grossAmount: g, ...s, momoReference: 'MOMO-5632984707', transferStatus: 'FAILED' as const,
      landownerTransfer: { reference: 'MOMO-LO-5632984707', status: 'FAILED' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-5632984708', status: 'FAILED' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-5632984709', status: 'FAILED' as const, amount: s.platformFee },
      timestamp: '2024-04-04T09:15:00Z',
    }
  })(),
  (() => {
    const g = 125000; const s = calcSplit(g)
    return {
      id: 'TXN-234567890123', goldbodSaleId: 'GBD-W3X4Y5Z6', licenseNumber: 'MRL-0397',
      grossAmount: g, ...s, momoReference: 'MOMO-6743095818', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-6743095818', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-6743095819', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-6743095820', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-03T14:45:00Z',
    }
  })(),
  (() => {
    const g = 41000; const s = calcSplit(g)
    return {
      id: 'TXN-245678901234', goldbodSaleId: 'GBD-X4Y5Z6A7', licenseNumber: 'MRL-0410',
      grossAmount: g, ...s, momoReference: 'MOMO-7854106929', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-7854106929', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-7854106930', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-7854106931', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-02T07:00:00Z',
    }
  })(),
  (() => {
    const g = 68000; const s = calcSplit(g)
    return {
      id: 'TXN-256789012345', goldbodSaleId: 'GBD-Y5Z6A7B8', licenseNumber: 'MRL-0423',
      grossAmount: g, ...s, momoReference: 'MOMO-8965217040', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-8965217040', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-8965217041', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-8965217042', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-04-01T11:20:00Z',
    }
  })(),
  (() => {
    const g = 92000; const s = calcSplit(g)
    return {
      id: 'TXN-267890123456', goldbodSaleId: 'GBD-Z6A7B8C9', licenseNumber: 'MRL-0436',
      grossAmount: g, ...s, momoReference: 'MOMO-9076328151', transferStatus: 'PENDING' as const,
      landownerTransfer: { reference: 'MOMO-LO-9076328151', status: 'PENDING' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-9076328152', status: 'PENDING' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-9076328153', status: 'PENDING' as const, amount: s.platformFee },
      timestamp: '2024-03-31T16:30:00Z',
    }
  })(),
  (() => {
    const g = 115000; const s = calcSplit(g)
    return {
      id: 'TXN-278901234567', goldbodSaleId: 'GBD-A7B8C9D0', licenseNumber: 'MRL-0449',
      grossAmount: g, ...s, momoReference: 'MOMO-0187439262', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-0187439262', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-0187439263', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-0187439264', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-03-30T09:45:00Z',
    }
  })(),
  (() => {
    const g = 58000; const s = calcSplit(g)
    return {
      id: 'TXN-289012345678', goldbodSaleId: 'GBD-B8C9D0E1', licenseNumber: 'MRL-0462',
      grossAmount: g, ...s, momoReference: 'MOMO-1298540373', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-1298540373', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-1298540374', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-1298540375', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-03-29T13:00:00Z',
    }
  })(),
  (() => {
    const g = 83000; const s = calcSplit(g)
    return {
      id: 'TXN-290123456789', goldbodSaleId: 'GBD-C9D0E1F2', licenseNumber: 'MRL-0475',
      grossAmount: g, ...s, momoReference: 'MOMO-2309651484', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-2309651484', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-2309651485', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-2309651486', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-03-28T08:30:00Z',
    }
  })(),
  (() => {
    const g = 135000; const s = calcSplit(g)
    return {
      id: 'TXN-301234567890', goldbodSaleId: 'GBD-D0E1F2G3', licenseNumber: 'MRL-0488',
      grossAmount: g, ...s, momoReference: 'MOMO-3410762595', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-3410762595', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-3410762596', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-3410762597', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-03-27T15:15:00Z',
    }
  })(),
  (() => {
    const g = 52000; const s = calcSplit(g)
    return {
      id: 'TXN-312345678901', goldbodSaleId: 'GBD-E1F2G3H4', licenseNumber: 'MRL-0042',
      grossAmount: g, ...s, momoReference: 'MOMO-4521873699', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-4521873699', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-4521873700', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-4521873701', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-03-25T11:00:00Z',
    }
  })(),
  (() => {
    const g = 71000; const s = calcSplit(g)
    return {
      id: 'TXN-323456789012', goldbodSaleId: 'GBD-F2G3H4I5', licenseNumber: 'MRL-0089',
      grossAmount: g, ...s, momoReference: 'MOMO-5632984710', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-5632984710', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-5632984711', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-5632984712', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-03-22T09:30:00Z',
    }
  })(),
  (() => {
    const g = 48000; const s = calcSplit(g)
    return {
      id: 'TXN-334567890123', goldbodSaleId: 'GBD-G3H4I5J6', licenseNumber: 'MRL-0113',
      grossAmount: g, ...s, momoReference: 'MOMO-6743095821', transferStatus: 'PENDING' as const,
      landownerTransfer: { reference: 'MOMO-LO-6743095821', status: 'PENDING' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-6743095822', status: 'PENDING' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-6743095823', status: 'PENDING' as const, amount: s.platformFee },
      timestamp: '2024-03-20T14:00:00Z',
    }
  })(),
  (() => {
    const g = 97000; const s = calcSplit(g)
    return {
      id: 'TXN-345678901234', goldbodSaleId: 'GBD-H4I5J6K7', licenseNumber: 'MRL-0145',
      grossAmount: g, ...s, momoReference: 'MOMO-7854106932', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-7854106932', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-7854106933', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-7854106934', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-03-18T10:45:00Z',
    }
  })(),
  (() => {
    const g = 63000; const s = calcSplit(g)
    return {
      id: 'TXN-356789012345', goldbodSaleId: 'GBD-I5J6K7L8', licenseNumber: 'MRL-0162',
      grossAmount: g, ...s, momoReference: 'MOMO-8965217043', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-8965217043', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-8965217044', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-8965217045', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-03-15T07:30:00Z',
    }
  })(),
  (() => {
    const g = 145000; const s = calcSplit(g)
    return {
      id: 'TXN-367890123456', goldbodSaleId: 'GBD-J6K7L8M9', licenseNumber: 'MRL-0177',
      grossAmount: g, ...s, momoReference: 'MOMO-9076328154', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-9076328154', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-9076328155', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-9076328156', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-03-12T12:00:00Z',
    }
  })(),
  (() => {
    const g = 39000; const s = calcSplit(g)
    return {
      id: 'TXN-378901234567', goldbodSaleId: 'GBD-K7L8M9N0', licenseNumber: 'MRL-0201',
      grossAmount: g, ...s, momoReference: 'MOMO-0187439265', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-0187439265', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-0187439266', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-0187439267', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-03-10T09:00:00Z',
    }
  })(),
  (() => {
    const g = 108000; const s = calcSplit(g)
    return {
      id: 'TXN-389012345678', goldbodSaleId: 'GBD-L8M9N0O1', licenseNumber: 'MRL-0215',
      grossAmount: g, ...s, momoReference: 'MOMO-1298540376', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-1298540376', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-1298540377', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-1298540378', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-03-08T15:30:00Z',
    }
  })(),
  (() => {
    const g = 25000; const s = calcSplit(g)
    return {
      id: 'TXN-390123456789', goldbodSaleId: 'GBD-M9N0O1P2', licenseNumber: 'MRL-0228',
      grossAmount: g, ...s, momoReference: 'MOMO-2309651487', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-2309651487', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-2309651488', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-2309651489', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-03-05T08:15:00Z',
    }
  })(),
  (() => {
    const g = 77000; const s = calcSplit(g)
    return {
      id: 'TXN-401234567890', goldbodSaleId: 'GBD-N0O1P2Q3', licenseNumber: 'MRL-0241',
      grossAmount: g, ...s, momoReference: 'MOMO-3410762598', transferStatus: 'SUCCESS' as const,
      landownerTransfer: { reference: 'MOMO-LO-3410762598', status: 'SUCCESS' as const, amount: s.landownerShare },
      graTransfer: { reference: 'MOMO-GRA-3410762599', status: 'SUCCESS' as const, amount: s.graShare },
      platformTransfer: { reference: 'MOMO-PLT-3410762600', status: 'SUCCESS' as const, amount: s.platformFee },
      timestamp: '2024-02-28T11:45:00Z',
    }
  })(),
]
