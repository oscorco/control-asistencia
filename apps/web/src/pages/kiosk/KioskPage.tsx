import { useState, useEffect, useRef } from 'react'
import { UserPlus, LogOut, ScanLine, CheckCircle, XCircle, Camera, RefreshCw } from 'lucide-react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { api, formatTime } from '@/services/api'
import { useAppStore } from '@/context/store'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { cn } from '@/utils/cn'
import type { DocumentType } from '@/types'

const checkInSchema = z.object({
  qrCode: z.string().optional(),
  documentType: z.string().min(1, 'Seleccione tipo'),
  documentNumber: z.string().min(1, 'Ingrese número'),
  firstName: z.string().min(2, 'Mínimo 2 caracteres'),
  lastName: z.string().min(2, 'Mínimo 2 caracteres'),
  email: z.string().email('Correo inválido').optional().or(z.literal('')),
  phone: z.string().min(10, 'Teléfono inválido').optional().or(z.literal('')),
  company: z.string().optional(),
  position: z.string().optional(),
  purpose: z.string().min(5, 'Mínimo 5 caracteres'),
  hostId: z.string().min(1, 'Seleccione anfitrión'),
})
type CheckInForm = z.infer<typeof checkInSchema>

const checkOutSchema = z.object({ qrCode: z.string().min(1, 'Escanee el código QR') })
type CheckOutForm = z.infer<typeof checkOutSchema>

const DOCUMENT_TYPES = [ {value:'CC',label:'Cédula de Ciudadanía'},{value:'CE',label:'Cédula de Extranjería'},{value:'PA',label:'Pasaporte'},{value:'NIT',label:'NIT'},{value:'TI',label:'Tarjeta de Identidad'} ]

export function KioskPage() {
  const { currentSite, setKioskMode, sites } = useAppStore()
  const [activeTab, setActiveTab] = useState<'checkin'|'checkout'>('checkin')
  const [preRegistrations, setPreRegistrations] = useState<any[]>([])
  const [hosts, setHosts] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [checkingOut, setCheckingOut] = useState(false)
  const [scanResult, setScanResult] = useState<{visitor:any;success:boolean;message:string}|null>(null)
  const [showScanResult, setShowScanResult] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())
  const videoRef = useRef<HTMLVideoElement>(null)
  const scanIntervalRef = useRef<number | null>(null)
  const [scanning, setScanning] = useState(false)

  useEffect(()=>{const i=setInterval(()=>setCurrentTime(new Date()),1000);return()=>clearInterval(i)},[])

  useEffect(()=>{if(currentSite){loadPreRegs();loadHosts()}},[currentSite])

  const loadPreRegs=async()=>{if(!currentSite)return;try{const res=await api.getPreRegistrations(currentSite.id,1,100);if(res.success&&res.data){const pending=res.data.data.filter((p:any)=>p.status==='pending'&&new Date(p.expiresAt)>new Date());setPreRegistrations(pending)}}catch{console.error('Error pre-regs')}}
  const loadHosts=async()=>{if(!currentSite)return;try{const res=await api.getUsers(currentSite.id);if(res.success&&res.data)setHosts(res.data.filter((u:any)=>u.role==='host'||u.role==='admin'))}catch{console.error('Error hosts')}}

  const handlePreRegSelect=(preReg:any)=>{checkInMethods.reset({qrCode:preReg.qrCode,documentType:preReg.visitorDocumentType,documentNumber:preReg.visitorDocumentNumber,firstName:preReg.visitorFirstName,lastName:preReg.visitorLastName,email:preReg.visitorEmail||'',phone:preReg.visitorPhone||'',company:preReg.visitorCompany||'',position:preReg.visitorPosition||'',purpose:preReg.purpose,hostId:preReg.hostId});setActiveTab('checkin')}

  const checkInMethods=useForm<CheckInForm>({resolver:zodResolver(checkInSchema),defaultValues:{documentType:'CC',purpose:''}})
  const checkOutMethods=useForm<CheckOutForm>({resolver:zodResolver(checkOutSchema)})

  const handleCheckIn=async(data:CheckInForm)=>{if(!currentSite)return;setLoading(true);try{const res=await api.checkInVisitor(currentSite.id,{...data,preRegistrationId:preRegistrations.find((p:any)=>p.qrCode===data.qrCode)?.id,qrCode:data.qrCode,documentType:data.documentType as DocumentType});if(res.success&&res.data){toast.success(`Bienvenido ${res.data.firstName} ${res.data.lastName}`);checkInMethods.reset({documentType:'CC',purpose:''});setScanResult({visitor:res.data,success:true,message:'Check-in exitoso'});setShowScanResult(true);loadPreRegs()}else{toast.error(res.error?.message||'Error');setScanResult({visitor:null,success:false,message:res.error?.message||'Error'});setShowScanResult(true)}}catch{toast.error('Error conexión');setScanResult({visitor:null,success:false,message:'Error conexión'});setShowScanResult(true)}finally{setLoading(false)}}

  const handleCheckOut=async(data:CheckOutForm)=>{if(!currentSite)return;setCheckingOut(true);try{const vRes=await api.getVisitors(currentSite.id,1,100);const found=vRes.data?.data.find((v:any)=>v.qrCode===data.qrCode&&v.status==='checked_in');if(!found)throw new Error('No se encontró un visitante activo con ese código');const res=await api.checkOutVisitor(found.id,currentSite.id);if(!res.success)throw new Error(res.error?.message||'No se pudo registrar la salida');toast.success(`Hasta luego ${res.data.firstName} ${res.data.lastName}`);checkOutMethods.reset();setScanResult({visitor:res.data,success:true,message:'Check-out exitoso'});setShowScanResult(true)}catch(e:any){toast.error(e.message||'Error');setScanResult({visitor:null,success:false,message:e.message});setShowScanResult(true)}finally{setCheckingOut(false)}}

  // Autodetección de QR con BarcodeDetector (si el navegador lo soporta).
  const startQrDetection=()=>{const Detector=(window as any).BarcodeDetector;if(!Detector){toast('Escaneo automático no disponible en este navegador. Puede ingresar el código manualmente.');return}
    let detector:any;try{detector=new Detector({formats:['qr_code']})}catch{return}
    scanIntervalRef.current=window.setInterval(async()=>{if(!videoRef.current)return;try{const codes=await detector.detect(videoRef.current);if(codes&&codes.length){const value=codes[0].rawValue as string;if(activeTab==='checkin')checkInMethods.setValue('qrCode',value);else checkOutMethods.setValue('qrCode',value);toast.success('Código detectado');stopScanning()}}catch{/* frame sin lectura */}},500)}

  const startScanning=async()=>{if(scanning)return
    const md=navigator.mediaDevices
    if(!md||typeof md.getUserMedia!=='function'){toast.error('La cámara requiere una conexión segura (HTTPS). Ingrese el código manualmente.');return}
    setScanning(true)
    try{const stream=await md.getUserMedia({video:{facingMode:'environment'}});if(videoRef.current){videoRef.current.srcObject=stream;await videoRef.current.play();startQrDetection()}}
    catch(e:any){const msg=e?.name==='NotAllowedError'?'Permiso de cámara denegado. Habilítelo o ingrese el código manualmente.':'No se pudo acceder a la cámara. Ingrese el código manualmente.';toast.error(msg);setScanning(false)}}

  const stopScanning=()=>{if(scanIntervalRef.current){clearInterval(scanIntervalRef.current);scanIntervalRef.current=null}if(videoRef.current?.srcObject){const s=videoRef.current.srcObject as MediaStream;s.getTracks().forEach(t=>t.stop());videoRef.current.srcObject=null}setScanning(false)}

  useEffect(()=>{if(showScanResult){const t=setTimeout(()=>{setShowScanResult(false);setScanResult(null)},4000);return()=>clearTimeout(t)}},[showScanResult])

  useEffect(()=>()=>stopScanning(),[])

  if(!currentSite)return <div className="flex flex-col items-center justify-center h-full min-h-[600px] text-center"><svg className="w-16 h-16 text-surface-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg><h2 className="text-2xl font-bold text-surface-900 mb-2">Seleccione una sede</h2><p className="text-surface-500 mb-6">Configure la sede en administración</p><Button variant="primary" onClick={()=>setKioskMode(false)}>Ir a Administración</Button></div>

  return (
    <div className="space-y-6">
      <div className="flex gap-4" role="tablist" aria-label="Operación"><button role="tab" aria-selected={activeTab==='checkin'} onClick={()=>setActiveTab('checkin')} className={cn('flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-semibold text-lg',activeTab==='checkin'?'bg-primary-600 text-white shadow-lg':'bg-surface-100 text-surface-600 hover:bg-surface-200')}>
        <UserPlus className="w-6 h-6"/>Entrada</button>
        <button role="tab" aria-selected={activeTab==='checkout'} onClick={()=>setActiveTab('checkout')} className={cn('flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-semibold text-lg',activeTab==='checkout'?'bg-primary-600 text-white shadow-lg':'bg-surface-100 text-surface-600 hover:bg-surface-200')}>
        <LogOut className="w-6 h-6"/>Salida</button></div>

      {preRegistrations.length>0&&activeTab==='checkin'&&(<Card className="bg-primary-50 border-primary-100"><div className="flex items-center gap-2 mb-3"><ScanLine className="w-5 h-5 text-primary-600"/><h3 className="font-semibold text-primary-800">Pre-registrados hoy</h3></div><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{preRegistrations.slice(0,6).map((p:any)=>(<button key={p.id} onClick={()=>handlePreRegSelect(p)} className="p-3 bg-white border border-surface-200 rounded-lg text-left hover:border-primary-300 hover:shadow-md transition-all text-sm"><div className="font-medium text-surface-900">{p.visitorFirstName} {p.visitorLastName}</div><div className="text-sm text-surface-500">{p.visitorCompany||'Sin empresa'}</div><div className="text-xs text-surface-400 mt-1">{formatTime(p.expectedAt)} · {p.hostName}</div></button>))}</div></Card>)}

      {activeTab==='checkin'&&(<Card padding="lg"><form onSubmit={checkInMethods.handleSubmit(handleCheckIn)} className="space-y-4"><div className="flex items-center gap-2 mb-4"><ScanLine className="w-6 h-6 text-primary-600"/><h3 className="text-lg font-semibold text-surface-900">Registro de Entrada</h3></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Input {...checkInMethods.register('qrCode')} label="Código QR / Pre-registro" placeholder="Escanee o ingrese código" error={checkInMethods.formState.errors.qrCode?.message}/><Controller name="documentType" control={checkInMethods.control} rules={{ required: 'Seleccione tipo' }} render={({ field }) => (<Select label="Tipo documento" options={DOCUMENT_TYPES} error={checkInMethods.formState.errors.documentType?.message} value={field.value} onChange={field.onChange} />)} /></div><Input {...checkInMethods.register('documentNumber')} label="Número documento" placeholder="1234567890" error={checkInMethods.formState.errors.documentNumber?.message}/><div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Input {...checkInMethods.register('firstName')} label="Nombres" placeholder="Juan" error={checkInMethods.formState.errors.firstName?.message}/><Input {...checkInMethods.register('lastName')} label="Apellidos" placeholder="Pérez" error={checkInMethods.formState.errors.lastName?.message}/></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Input {...checkInMethods.register('email')} label="Correo" placeholder="juan@empresa.com" type="email" error={checkInMethods.formState.errors.email?.message}/><Input {...checkInMethods.register('phone')} label="Teléfono" placeholder="+57 300 123 4567" error={checkInMethods.formState.errors.phone?.message}/></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Input {...checkInMethods.register('company')} label="Empresa" placeholder="Tech Solutions SAS"/><Input {...checkInMethods.register('position')} label="Cargo" placeholder="Ingeniero"/></div><Controller name="hostId" control={checkInMethods.control} rules={{ required: 'Seleccione anfitrión' }} render={({ field }) => (<Select label="Anfitrión" options={hosts.map((h:any)=>({value:h.id,label:h.name}))} placeholder="Seleccione anfitrión" error={checkInMethods.formState.errors.hostId?.message} value={field.value} onChange={field.onChange} />)} /><Input {...checkInMethods.register('purpose')} label="Motivo de la visita" placeholder="Reunión de trabajo" error={checkInMethods.formState.errors.purpose?.message}/><div className="flex gap-3"><Button type="button" variant="secondary" onClick={scanning?stopScanning:startScanning} fullWidth><Camera className="w-5 h-5"/>{scanning?'Detener':'Escanear QR'}</Button><Button type="button" variant="ghost" onClick={()=>checkInMethods.reset({documentType:'CC',purpose:''})}><RefreshCw className="w-5 h-5"/>Limpiar</Button></div>{scanning&&<div className="relative aspect-video bg-surface-900 rounded-lg overflow-hidden"><video ref={videoRef} className="w-full h-full object-cover" playsInline muted aria-label="Escáner QR"/><div className="absolute inset-0 flex items-center justify-center pointer-events-none"><div className="w-48 h-48 border-2 border-primary-500/50 rounded-lg relative"><div className="absolute -top-2 -left-2 w-4 h-4 border-t-2 border-l-2 border-primary-500"/><div className="absolute -top-2 -right-2 w-4 h-4 border-t-2 border-r-2 border-primary-500"/><div className="absolute -bottom-2 -left-2 w-4 h-4 border-b-2 border-l-2 border-primary-500"/><div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-2 border-r-2 border-primary-500"/></div></div></div>}<Button type="submit" fullWidth size="lg" loading={loading}><UserPlus className="w-5 h-5"/>Registrar Entrada</Button></form></Card>)}

      {activeTab==='checkout'&&(<Card padding="lg"><form onSubmit={checkOutMethods.handleSubmit(handleCheckOut)} className="space-y-4"><div className="flex items-center gap-2 mb-4"><LogOut className="w-6 h-6 text-primary-600"/><h3 className="text-lg font-semibold text-surface-900">Registro de Salida</h3></div><Input {...checkOutMethods.register('qrCode')} label="Código QR del visitante" placeholder="Escanee el QR del badge" error={checkOutMethods.formState.errors.qrCode?.message}/><div className="flex gap-3"><Button type="button" variant="secondary" onClick={scanning?stopScanning:startScanning} fullWidth><Camera className="w-5 h-5"/>{scanning?'Detener':'Escanear QR'}</Button><Button type="button" variant="ghost" onClick={()=>checkOutMethods.reset()}><RefreshCw className="w-5 h-5"/>Limpiar</Button></div>{scanning&&<div className="relative aspect-video bg-surface-900 rounded-lg overflow-hidden"><video ref={videoRef} className="w-full h-full object-cover" playsInline muted aria-label="Escáner QR"/><div className="absolute inset-0 flex items-center justify-center pointer-events-none"><div className="w-48 h-48 border-2 border-primary-500/50 rounded-lg relative"><div className="absolute -top-2 -left-2 w-4 h-4 border-t-2 border-l-2 border-primary-500"/><div className="absolute -top-2 -right-2 w-4 h-4 border-t-2 border-r-2 border-primary-500"/><div className="absolute -bottom-2 -left-2 w-4 h-4 border-b-2 border-l-2 border-primary-500"/><div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-2 border-r-2 border-primary-500"/></div></div></div>}<Button type="submit" fullWidth size="lg" loading={checkingOut} variant="danger" className="mt-2"><LogOut className="w-5 h-5"/>Registrar Salida</Button></form></Card>)}

      <Modal isOpen={showScanResult} onClose={()=>setShowScanResult(false)} title={scanResult?.success?'Operación Exitosa':'Error'} size="sm" showCloseButton={false} closeOnOverlayClick={false} closeOnEscape={false}><div className="text-center"><div className={cn('w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4',scanResult?.success?'bg-success-100 text-success-600':'bg-danger-100 text-danger-600')}>{scanResult?.success?(<CheckCircle className="w-8 h-8"/>):(<XCircle className="w-8 h-8"/>)}</div><h3 className="text-lg font-semibold text-surface-900 mb-2">{scanResult?.success?scanResult.message:'Error'}</h3>{!scanResult?.success&&<p className="text-surface-600 mb-4">{scanResult?.message}</p>}{scanResult?.success&&scanResult.visitor&&<div className="bg-surface-50 rounded-lg p-4 text-left mb-4"><p className="font-medium text-surface-900">{scanResult.visitor.firstName} {scanResult.visitor.lastName}</p><p className="text-sm text-surface-500">{scanResult.visitor.company||'Sin empresa'}</p><p className="text-sm text-surface-500">Badge: {scanResult.visitor.badgeNumber}</p><p className="text-sm text-surface-500">Anfitrión: {scanResult.visitor.hostName}</p></div>}<Button onClick={()=>setShowScanResult(false)} fullWidth>Continuar</Button></div></Modal>
    </div>
  )
}