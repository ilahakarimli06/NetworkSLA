import React, { createContext, useContext, useState, useEffect } from 'react'

type Language = 'en' | 'tr'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string, vars?: Record<string, string | number>) => string
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

// Translation dictionaries
const translations = {
  en: {
    // Header
    'header.systemActive': '⚡ System Active',
    'header.activeSlices': 'Active Slices',
    'header.searchPlaceholder': 'Search slices, profiles...',
    'header.administrator': 'Administrator',
    'header.myAccount': 'My Account',
    'header.profile': 'Profile',
    'header.settings': 'Settings',
    'header.support': 'Support',
    'header.signOut': 'Sign Out',
    
    // Sidebar
    'sidebar.title': '5G Network Slicing',
    'sidebar.subtitle': 'Management System',
    'sidebar.dashboard': 'Dashboard',
    'sidebar.networkSlices': 'Network Slices',
    'sidebar.slaProfiles': 'SLA Profiles',
    'sidebar.slaObjectives': 'SLA Objectives',
    'sidebar.advancedSettings': 'Advanced Settings',
    'sidebar.dashboardDesc': 'Overview and metrics',
    'sidebar.slicesDesc': 'Create and manage slices',
    'sidebar.profilesDesc': 'Service level agreements',
    'sidebar.objectivesDesc': 'Performance objectives',
    'sidebar.settingsDesc': 'System configuration',
    
    // Language
    'language.turkish': 'Turkish',
    'language.english': 'English',

    // Common
    'common.search': 'Search',
    'common.every': 'Every',
    'common.seconds': 'seconds',
    'common.minutes': 'minutes',
    'common.hours': 'hours',
    'common.sec': 'sec',
    'common.min': 'min',
    'common.hr': 'hr',
    'common.name': 'Name',
    'common.category': 'Category',
    'common.status': 'Status',
    'common.unit': 'Unit',
    'common.value': 'Value',
    'common.actions': 'Actions',
    'common.ok': 'OK',
    'common.cancel': 'Cancel',
    'common.save': 'Save',
    'common.update': 'Update',
    'common.create': 'Create',
    'common.add': 'Add',
    'common.delete': 'Delete',
    'common.deactivate': 'Deactivate',

    // Categories
    'category.HighPerformance': 'High Performance',
    'category.Standard': 'Standard',
    'category.IoTOptimized': 'IoT Optimized',
    'category.MissionCritical': 'Mission Critical',
    'category.MassiveConnectivity': 'Massive Connectivity',
    'category.LatencySensitive': 'Latency Sensitive',
    'category.BandwidthIntensive': 'Bandwidth Intensive',
    'category.SecureComm': 'Secure Communication',
    'category.Vehicular': 'Vehicular',
    'category.RemoteControl': 'Remote Control',
    'category.EnergyEfficient': 'Energy Efficient',

    // Status
    'status.ACTIVE': 'Active',
    'status.INACTIVE': 'Inactive',
    'status.DEPRECATED': 'Deprecated',

    // SLA Profiles UI
    'slaProfiles.createTitle': 'Create New SLA Profile',
    'slaProfiles.editTitle': 'Edit SLA Profile',
    'slaProfiles.description': 'Configure the service level agreement parameters for this profile.',
    'slaProfiles.requiredNote': '* All objective fields marked with * are required',
    'slaProfiles.objectives': 'SLA Objectives',
    'slaProfiles.addObjective': 'Add Objective',
    'slaProfiles.noObjectives': 'No objectives added yet. Click "Add Objective" to create your first SLA objective.',
    'slaProfiles.profileName': 'Profile Name',
    'slaProfiles.adjustmentFrequency': 'Adjustment Frequency',
    'slaProfiles.searchPlaceholder': 'Search profiles...',
    'slaProfiles.filterByCategory': 'Filter by Category',
    'slaProfiles.filterByStatus': 'Filter by Status',
    'slaProfiles.selectStatus': 'Select status',

    // Objective Fields
    'objective.metricName': 'Metric Name',
    'objective.targetValue': 'Target Value',
    'objective.unit': 'Unit',
    'objective.measurementInterval': 'Measurement Interval',
    'objective.every': 'Every',

    // Validation
    'validation.formTitle': 'Form Validation Required',
    'validation.formHint': 'Please complete all required fields marked with * before creating the profile.',
    'validation.fieldsNeedAttention': 'The following fields need attention:',
    'validation.okButton': "Got it, I'll fix these",
    'validation.objectiveMetricNameRequired': 'Objective {index}: Metric Name is required',
    'validation.objectiveTargetValueRequired': 'Objective {index}: Target Value must be greater than 0',
    'validation.objectiveUnitRequired': 'Objective {index}: Unit is required',
    'validation.objectiveIntervalValueRequired': 'Objective {index}: Measurement Interval must be greater than 0',
    'validation.objectiveIntervalUnitRequired': 'Objective {index}: Interval Unit is required',
    'validation.objectiveMetricTypeRequired': 'Objective {index}: Metric Type is required',
    'validation.atLeastOneObjective': 'At least one SLA objective is required when creating a new profile.',
    'validation.duplicateProfileName': 'A profile with the name "{name}" already exists. Please choose a different name.',

    // Objectives module
    'objectives.title': 'SLA Objectives Management',
    'objectives.createNew': 'Create New SLA Objective',
    'objectives.edit': 'Edit SLA Objective',
    'objectives.create': 'Create New SLA Objective',
    'objectives.name': 'Objective Name',
    'objectives.metricType': 'Metric Type',
    'objectives.targetValue': 'Target Value',
    'objectives.unit': 'Unit',
    'objectives.measurementInterval': 'Measurement Interval',
    'objectives.listTitle': 'SLA Objectives List',
    'objectives.table.metricName': 'Objective Name',
    'objectives.table.metricType': 'Metric Type',
    'objectives.table.targetValue': 'Target Value',
    'objectives.table.status': 'Status',
    'objectives.table.creationDate': 'Creation Date',
    'objectives.table.actions': 'Actions',
    'objectives.noData': 'No SLA objectives found. Create your first objective to get started.',
    'objectives.intervalLabel': 'Interval',

    // Toast & Error messages
    'toast.error': 'Error',
    'toast.success': 'Success',
    'errors.loadObjectives': 'Failed to load SLA objectives from backend',
    'errors.saveObjective': 'Failed to save SLA objective. Please try again.',
    'errors.deleteObjective': 'Failed to delete SLA objective. Please try again.',
    'objective.created': 'SLA objective created successfully.',
    'objective.updated': 'SLA objective updated successfully.',
    'objective.deleted': 'SLA objective deleted successfully.',

    // Validation (objectives form)
    'validation.metricNameRequired': 'Metric name is required',
    'validation.metricTypeRequired': 'Metric type is required',
    'validation.targetValueRequired': 'Target value must be greater than 0',
    'validation.unitRequired': 'Unit is required',

    // Slices list / pages
    'slices.delete.success': 'Network slice deleted successfully',
    'slices.delete.error': 'Failed to delete network slice',
    'slices.refresh.success': 'Network slices refreshed successfully',
    'slices.refresh.error': 'Failed to refresh network slices',
    'slices.load.error': 'Failed to load slice data. Please try again.',
    'slices.update.success': 'Slice updated successfully.',
    'slices.update.error': 'Failed to update slice. Please try again.',

    // Resource profiles pages
    'resourceProfiles.load.error': 'Failed to load resource profile',
    'resourceProfiles.update.success': 'Resource profile updated successfully',
    'resourceProfiles.update.duplicate': 'A resource profile with this name already exists. Please choose a different name.',
    'resourceProfiles.update.error': 'Failed to update resource profile',
    'resourceProfiles.create.success': 'Resource profile created successfully',
    'resourceProfiles.create.duplicate': 'A resource profile with this name already exists. Please choose a different name.',
    'resourceProfiles.create.error': 'Failed to create resource profile',
    'resourceProfiles.table.name': 'Name',
    'resourceProfiles.table.status': 'Status',
    'resourceProfiles.table.totalBandwidth': 'Total Bandwidth',
    'resourceProfiles.table.maxRanChannels': 'Max RAN Channels',
    'resourceProfiles.table.nfCapacities': 'NF Capacities',
    'resourceProfiles.table.created': 'Created',
    'resourceProfiles.table.actions': 'Actions',
    'resourceProfiles.labels.profileName': 'Profile Name *',
    'resourceProfiles.labels.status': 'Status',
    'resourceProfiles.labels.totalBandwidth': 'Total Bandwidth (MHz) *',
    'resourceProfiles.labels.maxRanChannels': 'Max RAN Channels *',
    'resourceProfiles.labels.nfType': 'NF Type',
    'resourceProfiles.labels.maxInstances': 'Max Instances',

    // SLA Profiles table heads and dialogs
    'slaProfiles.table.profile': 'Profile',
    'slaProfiles.table.category': 'Category',
    'slaProfiles.table.objectives': 'Objectives',
    'slaProfiles.table.adjustmentFrequency': 'Adjustment Frequency',
    'slaProfiles.table.usage': 'Usage',
    'slaProfiles.table.status': 'Status',
    'slaProfiles.objectivesDialog.title': 'SLA Objectives',
    'slaProfiles.objectivesDialog.description': 'Manage objectives for this profile',
    'slaProfiles.addObjectiveDialog.title': 'Add New Objective',
    'slaProfiles.addObjectiveDialog.description': 'Fill in the objective details below',
    'objective.metric': 'Metric',

    // Network Slices - list page
    'networkSlices.title': 'Network Slices',
    'networkSlices.manageDesc': 'Manage network slice configurations',
    'networkSlices.searchPlaceholder': 'Search by name or differentiator...',
    'networkSlices.filterByPriority': 'Filter by Priority',
    'networkSlices.filterByStatus': 'Filter by Status',
    'networkSlices.refresh': 'Refresh',
    'networkSlices.retry': 'Retry',
    'networkSlices.create': 'Create Slice',
    'networkSlices.table.name': 'Name',
    'networkSlices.table.sst': 'SST',
    'networkSlices.table.differentiator': 'Differentiator',
    'networkSlices.table.bandwidth': 'Bandwidth',
    'networkSlices.table.gbrmbr': 'GBR/MBR',
    'networkSlices.table.latencyReq': 'Latency Req.',
    'networkSlices.table.priority': 'Priority',
    'networkSlices.table.isolation': 'Isolation',
    'networkSlices.table.status': 'Status',
    'networkSlices.table.createdAt': 'Created At',
    'networkSlices.table.actions': 'Actions',
    'networkSlices.pagination.showing': 'Showing {from} to {to} of {total} results',
    'networkSlices.pagination.previous': 'Previous',
    'networkSlices.pagination.next': 'Next',
    'networkSlices.pagination.pageOf': 'Page {page} of {totalPages}',
    'networkSlices.empty.title': 'No slices found',
    'networkSlices.empty.tryAdjust': 'Try adjusting your search criteria',
    'networkSlices.empty.createFirst': 'Create your first network slice to get started',
    'networkSlices.confirm.deleteTitle': 'Delete Network Slice',
    'networkSlices.confirm.deleteDesc': 'Are you sure you want to delete this network slice? This action cannot be undone.',

    // Edit slice page
    'networkSlices.loading': 'Loading slice data...',
    'networkSlices.errorLoading': 'Error Loading Slice',
    'networkSlices.sliceNotFound': 'Slice not found',
    'networkSlices.backToList': 'Back to Slices',
    'networkSlices.back': 'Back',
    'networkSlices.editTitle': 'Edit Network Slice',
    'networkSlices.editDesc': 'Configure and manage slice settings',
  },
  tr: {
    // Header
    'header.systemActive': '⚡ Sistem Aktif',
    'header.activeSlices': 'Aktif Dilim',
    'header.searchPlaceholder': 'Dilim, profil ara...',
    'header.administrator': 'Yönetici',
    'header.myAccount': 'Hesabım',
    'header.profile': 'Profil',
    'header.settings': 'Ayarlar',
    'header.support': 'Destek',
    'header.signOut': 'Çıkış Yap',
    
    // Sidebar
    'sidebar.title': '5G Ağ Dilimleme',
    'sidebar.subtitle': 'Yönetim Sistemi',
    'sidebar.dashboard': 'Kontrol Paneli',
    'sidebar.networkSlices': 'Ağ Dilimleri',
    'sidebar.slaProfiles': 'SLA Profilleri',
    'sidebar.slaObjectives': 'SLA Hedefleri',
    'sidebar.advancedSettings': 'Gelişmiş Ayarlar',
    'sidebar.dashboardDesc': 'Genel bakış ve metrikler',
    'sidebar.slicesDesc': 'Dilim oluştur ve yönet',
    'sidebar.profilesDesc': 'Servis seviye anlaşmaları',
    'sidebar.objectivesDesc': 'Performans hedefleri',
    'sidebar.settingsDesc': 'Sistem konfigürasyonu',
    
    // Language
    'language.turkish': 'Türkçe',
    'language.english': 'İngilizce',

    // Common
    'common.search': 'Ara',
    'common.every': 'Her',
    'common.seconds': 'saniye',
    'common.minutes': 'dakika',
    'common.hours': 'saat',
    'common.sec': 'sn',
    'common.min': 'dk',
    'common.hr': 'sa',
    'common.name': 'Ad',
    'common.category': 'Kategori',
    'common.status': 'Durum',
    'common.unit': 'Birim',
    'common.value': 'Değer',
    'common.actions': 'İşlemler',
    'common.ok': 'Tamam',
    'common.cancel': 'İptal',
    'common.save': 'Kaydet',
    'common.update': 'Güncelle',
    'common.create': 'Oluştur',
    'common.add': 'Ekle',
    'common.delete': 'Sil',
    'common.deactivate': 'Devre Dışı Bırak',

    // Categories
    'category.HighPerformance': 'Yüksek Performans',
    'category.Standard': 'Standart',
    'category.IoTOptimized': 'IoT Optimizeli',
    'category.MissionCritical': 'Görev Kritik',
    'category.MassiveConnectivity': 'Kitle Bağlantı',
    'category.LatencySensitive': 'Gecikme Hassas',
    'category.BandwidthIntensive': 'Bant Genişliği Yoğun',
    'category.SecureComm': 'Güvenli İletişim',
    'category.Vehicular': 'Araç İçi',
    'category.RemoteControl': 'Uzaktan Kontrol',
    'category.EnergyEfficient': 'Enerji Verimli',

    // Status
    'status.ACTIVE': 'Aktif',
    'status.INACTIVE': 'Pasif',
    'status.DEPRECATED': 'Kullanımdan Kaldırıldı',

    // SLA Profiles UI
    'slaProfiles.createTitle': 'Yeni SLA Profili Oluştur',
    'slaProfiles.editTitle': 'SLA Profilini Düzenle',
    'slaProfiles.description': 'Bu profil için hizmet seviyesi anlaşması parametrelerini yapılandırın.',
    'slaProfiles.requiredNote': '* * ile işaretli tüm hedef alanları zorunludur',
    'slaProfiles.objectives': 'SLA Hedefleri',
    'slaProfiles.addObjective': 'Hedef Ekle',
    'slaProfiles.noObjectives': 'Henüz hedef eklenmedi. İlk SLA hedefinizi oluşturmak için "Hedef Ekle"ye tıklayın.',
    'slaProfiles.profileName': 'Profil Adı',
    'slaProfiles.adjustmentFrequency': 'Ayarlama Sıklığı',
    'slaProfiles.searchPlaceholder': 'Profil ara...',
    'slaProfiles.filterByCategory': 'Kategoriye Göre Filtrele',
    'slaProfiles.filterByStatus': 'Duruma Göre Filtrele',
    'slaProfiles.selectStatus': 'Durum seçin',

    // Objective Fields
    'objective.metricName': 'Metrik Adı',
    'objective.targetValue': 'Hedef Değer',
    'objective.unit': 'Birim',
    'objective.measurementInterval': 'Ölçüm Aralığı',
    'objective.every': 'Her',

    // Validation
    'validation.formTitle': 'Form Doğrulama Gerekli',
    'validation.formHint': 'Profili oluşturmadan önce * ile işaretli tüm zorunlu alanları doldurun.',
    'validation.fieldsNeedAttention': 'Dikkat edilmesi gereken alanlar:',
    'validation.okButton': 'Anladım, düzelteceğim',
    'validation.objectiveMetricNameRequired': 'Hedef {index}: Metrik adı gereklidir',
    'validation.objectiveTargetValueRequired': 'Hedef {index}: Hedef değer 0\'dan büyük olmalıdır',
    'validation.objectiveUnitRequired': 'Hedef {index}: Birim gereklidir',
    'validation.objectiveIntervalValueRequired': 'Hedef {index}: Ölçüm aralığı 0\'dan büyük olmalıdır',
    'validation.objectiveIntervalUnitRequired': 'Hedef {index}: Aralık birimi gereklidir',
    'validation.objectiveMetricTypeRequired': 'Hedef {index}: Metrik tipi gereklidir',
    'validation.atLeastOneObjective': 'Yeni bir profil oluştururken en az bir SLA hedefi gereklidir.',
    'validation.duplicateProfileName': '"{name}" adlı bir profil zaten mevcut. Lütfen farklı bir ad seçin.',

    // Objectives module
    'objectives.title': 'SLA Hedefleri Yönetimi',
    'objectives.createNew': 'Yeni SLA Hedefi Oluştur',
    'objectives.edit': 'SLA Hedefini Düzenle',
    'objectives.create': 'Yeni SLA Hedefi Oluştur',
    'objectives.name': 'Hedef Adı',
    'objectives.metricType': 'Metrik Tipi',
    'objectives.targetValue': 'Hedef Değer',
    'objectives.unit': 'Birim',
    'objectives.measurementInterval': 'Ölçüm Aralığı',
    'objectives.listTitle': 'SLA Hedefleri Listesi',
    'objectives.table.metricName': 'Hedef Adı',
    'objectives.table.metricType': 'Metrik Tipi',
    'objectives.table.targetValue': 'Hedef Değer',
    'objectives.table.status': 'Durum',
    'objectives.table.creationDate': 'Oluşturma Tarihi',
    'objectives.table.actions': 'İşlemler',
    'objectives.noData': 'SLA hedefi bulunamadı. Başlamak için ilk hedefinizi oluşturun.',
    'objectives.intervalLabel': 'Aralık',

    // Toast & Error messages
    'toast.error': 'Hata',
    'toast.success': 'Başarılı',
    'errors.loadObjectives': 'SLA hedefleri yüklenemedi',
    'errors.saveObjective': 'SLA hedefi kaydedilemedi. Lütfen tekrar deneyin.',
    'errors.deleteObjective': 'SLA hedefi silinemedi. Lütfen tekrar deneyin.',
    'objective.created': 'SLA hedefi başarıyla oluşturuldu.',
    'objective.updated': 'SLA hedefi başarıyla güncellendi.',
    'objective.deleted': 'SLA hedefi başarıyla silindi.',

    // Validation (objectives form)
    'validation.metricNameRequired': 'Metrik adı gereklidir',
    'validation.metricTypeRequired': 'Metrik tipi gereklidir',
    'validation.targetValueRequired': 'Hedef değer 0\'dan büyük olmalıdır',
    'validation.unitRequired': 'Birim gereklidir',

    // Slices list / pages
    'slices.delete.success': 'Ağ dilimi başarıyla silindi',
    'slices.delete.error': 'Ağ dilimi silinemedi',
    'slices.refresh.success': 'Ağ dilimleri başarıyla yenilendi',
    'slices.refresh.error': 'Ağ dilimleri yenilenemedi',
    'slices.load.error': 'Dilim verileri yüklenemedi. Lütfen tekrar deneyin.',
    'slices.update.success': 'Dilim başarıyla güncellendi.',
    'slices.update.error': 'Dilim güncellenemedi. Lütfen tekrar deneyin.',

    // Resource profiles pages
    'resourceProfiles.load.error': 'Kaynak profili yüklenemedi',
    'resourceProfiles.update.success': 'Kaynak profili başarıyla güncellendi',
    'resourceProfiles.update.duplicate': 'Bu isimde bir kaynak profili zaten var. Lütfen farklı bir isim seçin.',
    'resourceProfiles.update.error': 'Kaynak profili güncellenemedi',
    'resourceProfiles.create.success': 'Kaynak profili başarıyla oluşturuldu',
    'resourceProfiles.create.duplicate': 'Bu isimde bir kaynak profili zaten var. Lütfen farklı bir isim seçin.',
    'resourceProfiles.create.error': 'Kaynak profili oluşturulamadı',
    'resourceProfiles.table.name': 'Ad',
    'resourceProfiles.table.status': 'Durum',
    'resourceProfiles.table.totalBandwidth': 'Toplam Bant Genişliği',
    'resourceProfiles.table.maxRanChannels': 'Maks RAN Kanalı',
    'resourceProfiles.table.nfCapacities': 'NF Kapasiteleri',
    'resourceProfiles.table.created': 'Oluşturma',
    'resourceProfiles.table.actions': 'İşlemler',
    'resourceProfiles.labels.profileName': 'Profil Adı *',
    'resourceProfiles.labels.status': 'Durum',
    'resourceProfiles.labels.totalBandwidth': 'Toplam Bant Genişliği (MHz) *',
    'resourceProfiles.labels.maxRanChannels': 'Maks RAN Kanalı *',
    'resourceProfiles.labels.nfType': 'NF Tipi',
    'resourceProfiles.labels.maxInstances': 'Maks Örnek',

    // SLA Profiles table heads and dialogs
    'slaProfiles.table.profile': 'Profil',
    'slaProfiles.table.category': 'Kategori',
    'slaProfiles.table.objectives': 'Hedefler',
    'slaProfiles.table.adjustmentFrequency': 'Ayarlama Sıklığı',
    'slaProfiles.table.usage': 'Kullanım',
    'slaProfiles.table.status': 'Durum',
    'slaProfiles.objectivesDialog.title': 'SLA Hedefleri',
    'slaProfiles.objectivesDialog.description': 'Bu profil için hedefleri yönetin',
    'slaProfiles.addObjectiveDialog.title': 'Yeni Hedef Ekle',
    'slaProfiles.addObjectiveDialog.description': 'Aşağıdaki hedef detaylarını doldurun',
    'objective.metric': 'Metrik',

    // Network Slices - list page
    'networkSlices.title': 'Ağ Dilimleri',
    'networkSlices.manageDesc': 'Ağ dilimi yapılandırmalarını yönetin',
    'networkSlices.searchPlaceholder': 'Ada veya ayrıştırıcıya göre ara...',
    'networkSlices.filterByPriority': 'Önceliğe Göre Filtrele',
    'networkSlices.filterByStatus': 'Duruma Göre Filtrele',
    'networkSlices.refresh': 'Yenile',
    'networkSlices.retry': 'Tekrar Dene',
    'networkSlices.create': 'Dilim Oluştur',
    'networkSlices.table.name': 'Ad',
    'networkSlices.table.sst': 'SST',
    'networkSlices.table.differentiator': 'Ayrıştırıcı',
    'networkSlices.table.bandwidth': 'Bant Genişliği',
    'networkSlices.table.gbrmbr': 'GBR/MBR',
    'networkSlices.table.latencyReq': 'Gecikme Gerek.',
    'networkSlices.table.priority': 'Öncelik',
    'networkSlices.table.isolation': 'İzolasyon',
    'networkSlices.table.status': 'Durum',
    'networkSlices.table.createdAt': 'Oluşturma',
    'networkSlices.table.actions': 'İşlemler',
    'networkSlices.pagination.showing': '{from} - {to} / {total} sonuç',
    'networkSlices.pagination.previous': 'Önceki',
    'networkSlices.pagination.next': 'Sonraki',
    'networkSlices.pagination.pageOf': 'Sayfa {page} / {totalPages}',
    'networkSlices.empty.title': 'Dilim bulunamadı',
    'networkSlices.empty.tryAdjust': 'Arama kriterlerinizi güncellemeyi deneyin',
    'networkSlices.empty.createFirst': 'Başlamak için ilk ağ diliminizi oluşturun',
    'networkSlices.confirm.deleteTitle': 'Ağ Dilimini Sil',
    'networkSlices.confirm.deleteDesc': 'Bu ağ dilimini silmek istediğinize emin misiniz? Bu işlem geri alınamaz.',

    // Edit slice page
    'networkSlices.loading': 'Dilim verileri yükleniyor...',
    'networkSlices.errorLoading': 'Dilim Yükleme Hatası',
    'networkSlices.sliceNotFound': 'Dilim bulunamadı',
    'networkSlices.backToList': 'Dilimlere Dön',
    'networkSlices.back': 'Geri',
    'networkSlices.editTitle': 'Ağ Dilimini Düzenle',
    'networkSlices.editDesc': 'Dilim ayarlarını yapılandırın ve yönetin',
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('en')

  // Load saved language from localStorage
  useEffect(() => {
    const savedLanguage = localStorage.getItem('language') as Language
    if (savedLanguage && (savedLanguage === 'en' || savedLanguage === 'tr')) {
      setLanguage(savedLanguage)
    }
  }, [])

  // Save language to localStorage when changed
  const changeLanguage = (lang: Language) => {
    setLanguage(lang)
    localStorage.setItem('language', lang)
  }

// Translation function (flat key lookup with simple variable interpolation)
const t = (key: string, vars?: Record<string, string | number>): string => {
  const template = (translations as any)[language]?.[key] ?? key
  if (!vars) return template
  return Object.keys(vars).reduce((acc, k) => acc.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k])), template)
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage: changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
} 