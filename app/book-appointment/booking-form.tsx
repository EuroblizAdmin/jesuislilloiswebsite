"use client"

import { useRef, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { useLanguage } from "@/contexts/language-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { format } from "date-fns"
import { CalendarIcon, Clock, CheckCircle2, User, Mail, Phone, MessageSquare } from "lucide-react"

import { cn } from "@/lib/utils"
import { createBookingSchema, toDateString, TIME_SLOTS, type BookingField } from "@/lib/booking-schema"

const timeSlots = TIME_SLOTS

type FieldErrors = Partial<Record<BookingField, string>>

export interface ExpeditionOption {
  slug: string
  title_en: string
  title_fr: string
  tagline_en: string
  tagline_fr: string
}

export function BookingForm({ expeditions }: { expeditions: ExpeditionOption[] }) {
  const { t, language } = useLanguage()
  const [date, setDate] = useState<Date>()
  const [selectedService, setSelectedService] = useState("")
  const [selectedTime, setSelectedTime] = useState("")
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")
  const [honeypot, setHoneypot] = useState("")
  const loadedAt = useRef(Date.now())

  const services = expeditions.map(exp => ({
    value: exp.slug,
    label: language === "fr" ? exp.title_fr || exp.title_en : exp.title_en,
    tagline: language === "fr" ? exp.tagline_fr || exp.tagline_en : exp.tagline_en,
  }))

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    guests: "1",
    message: "",
  })

  const clearError = (field: keyof FieldErrors) =>
    setErrors(prev => (prev[field] ? { ...prev, [field]: undefined } : prev))

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    clearError(field as keyof FieldErrors)
  }

  const buildPayload = () => ({
    ...formData,
    service: selectedService || undefined,
    date: date ? toDateString(date) : undefined, // yyyy-MM-dd, no timezone shift
    time: selectedTime || undefined,
  })

  const validate = (): FieldErrors => {
    const result = createBookingSchema({
      expeditionSlugs: expeditions.map(x => x.slug),
      minDate: toDateString(new Date()),
      messages: t.bookingPage.form.errors,
    }).safeParse(buildPayload())
    if (result.success) return {}
    const out: FieldErrors = {}
    for (const issue of result.error.issues) {
      const key = issue.path[0] as BookingField
      if (!out[key]) out[key] = issue.message
    }
    return out
  }

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    if (isSubmitting) return
    setSubmitError("")
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) {
      document.getElementById(Object.keys(found)[0])?.focus()
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch("/api/book-appointment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...buildPayload(),
          website: honeypot, // honeypot: must stay empty
          elapsedMs: Date.now() - loadedAt.current, // time trap
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.ok) {
        setIsSubmitted(true)
      } else if (res.status === 400 && data.fields) {
        setErrors(data.fields)
      } else if (res.status === 429) {
        setSubmitError(t.bookingPage.form.errors.tooMany)
      } else {
        setSubmitError(t.bookingPage.form.errors.generic)
      }
    } catch {
      setSubmitError(t.bookingPage.form.errors.generic)
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectedServiceDetails = services.find(s => s.value === selectedService)

  if (isSubmitted) {
    return (
      <main className="min-h-screen">
        <Navbar />
        <div className="container mx-auto px-4 py-20 max-w-2xl">
          <Card className="text-center shadow-2xl border-primary/20">
            <CardContent className="pt-12 pb-12">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10 text-primary" />
              </div>
              <h1 className="text-4xl font-bold text-foreground mb-4">
                {t.bookingPage.success.title}
              </h1>
              <p className="text-lg text-muted-foreground mb-8">
                {t.bookingPage.success.message}
              </p>
              <div className="bg-muted/30 rounded-lg p-6 mb-8 text-left">
                <h3 className="font-bold text-lg mb-4">{t.bookingPage.success.summary}</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t.bookingPage.summary.service}:</span>
                    <span className="font-medium">{selectedServiceDetails?.label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t.bookingPage.summary.date}:</span>
                    <span className="font-medium">{date ? format(date, "PPP") : "Not selected"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t.bookingPage.summary.time}:</span>
                    <span className="font-medium">{selectedTime}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t.bookingPage.summary.guests}:</span>
                    <span className="font-medium">{formData.guests}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-4 justify-center">
                <Button onClick={() => window.location.href = "/"} variant="outline">
                  {t.bookingPage.success.home}
                </Button>
                <Button onClick={() => window.location.href = "/expedition"}>
                  {t.bookingPage.success.services}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </main>
    )
  }

  return (
    <main className="min-h-screen">
      <Navbar />

      {/* Hero Section */}
      <section className="relative h-[40vh] w-full overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 to-black/40 z-10" />
        <img
          src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?q=80&w=2070"
          alt="Book Appointment"
          className="object-cover absolute inset-0 w-full h-full"
        />
        <div className="absolute inset-0 z-20 flex items-center justify-center">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-4 animate-fade-in-up">
              {t.bookingPage.hero.title}
            </h1>
            <p className="text-xl text-white/90 max-w-2xl mx-auto animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
              {t.bookingPage.hero.subtitle}
            </p>
          </div>
        </div>
      </section>

      {/* Booking Form Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Left Column - Form */}
            <div className="lg:col-span-2">
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="text-3xl">{t.bookingPage.form.title}</CardTitle>
                  <CardDescription>
                    {t.bookingPage.form.subtitle}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} noValidate className="space-y-6">
                    {/* Service Selection */}
                    <div className="space-y-2">
                      <Label htmlFor="service" className="text-base flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-primary" />
                        {t.bookingPage.form.service.label} *
                      </Label>
                      <Select value={selectedService} onValueChange={(v) => { setSelectedService(v); clearError("service") }}>
                        <SelectTrigger id="service" className="h-12 w-full data-[size=default]:h-12" aria-invalid={!!errors.service}>
                          {/* Show only the title in the trigger so its height/width stay constant; the tagline is dropdown-only */}
                          <SelectValue placeholder={t.bookingPage.form.service.placeholder}>
                            <span className="truncate">{selectedServiceDetails?.label}</span>
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {services.map((service) => (
                            <SelectItem key={service.value} value={service.value}>
                              <div className="flex flex-col">
                                <span>{service.label}</span>
                                {service.tagline && <span className="text-xs opacity-70">{service.tagline}</span>}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                        {errors.service && <p className="text-sm text-destructive" role="alert">{errors.service}</p>}
                    </div>

                    {/* Date and Time */}
                    <div className="grid md:grid-cols-2 gap-4 items-start">
                      <div className="flex flex-col gap-2">
                        <Label htmlFor="date" className="text-base flex items-center gap-2 h-6">
                          <CalendarIcon className="w-4 h-4 text-primary" />
                          {t.bookingPage.form.date.label} *
                        </Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              id="date"
                              type="button"
                              variant="outline"
                              aria-invalid={!!errors.date}
                              className={cn(
                                "w-full h-12 justify-start text-left font-normal",
                                !date && "text-muted-foreground",
                                errors.date && "border-destructive"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {date ? format(date, "PPP") : t.bookingPage.form.date.placeholder}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <Calendar
                              mode="single"
                              selected={date}
                              onSelect={(d) => { setDate(d); clearError("date") }}
                              initialFocus
                              disabled={(d) => { const t0 = new Date(); t0.setHours(0, 0, 0, 0); return d < t0 }}
                            />
                          </PopoverContent>
                        </Popover>
                        {errors.date && <p className="text-sm text-destructive" role="alert">{errors.date}</p>}
                      </div>

                      <div className="flex flex-col gap-2">
                        <Label htmlFor="time" className="text-base flex items-center gap-2 h-6">
                          <Clock className="w-4 h-4 text-primary" />
                          {t.bookingPage.form.time.label} *
                        </Label>
                        <Select value={selectedTime} onValueChange={(v) => { setSelectedTime(v); clearError("time") }}>
                          <SelectTrigger id="time" className="h-12 w-full data-[size=default]:h-12" aria-invalid={!!errors.time}>
                            <SelectValue placeholder={t.bookingPage.form.time.placeholder} />
                          </SelectTrigger>
                          <SelectContent>
                            {timeSlots.map((time) => (
                              <SelectItem key={time} value={time}>
                                {time}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errors.time && <p className="text-sm text-destructive" role="alert">{errors.time}</p>}
                      </div>
                    </div>

                    {/* Personal Information */}
                    <div className="space-y-4 pt-4 border-t border-border">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <User className="w-5 h-5 text-primary" />
                        {t.bookingPage.form.personal}
                      </h3>

                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="firstName">{t.bookingPage.form.firstName} *</Label>
                          <Input
                            id="firstName"
                            placeholder="John"
                            value={formData.firstName}
                            onChange={(e) => handleInputChange("firstName", e.target.value)}
                            className="h-12"
                            aria-invalid={!!errors.firstName}
                          />
                          {errors.firstName && <p className="text-sm text-destructive" role="alert">{errors.firstName}</p>}
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="lastName">{t.bookingPage.form.lastName} *</Label>
                          <Input
                            id="lastName"
                            placeholder="Doe"
                            value={formData.lastName}
                            onChange={(e) => handleInputChange("lastName", e.target.value)}
                            className="h-12"
                            aria-invalid={!!errors.lastName}
                          />
                          {errors.lastName && <p className="text-sm text-destructive" role="alert">{errors.lastName}</p>}
                        </div>
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="email" className="flex items-center gap-2">
                            <Mail className="w-4 h-4" />
                            {t.bookingPage.form.email} *
                          </Label>
                          <Input
                            id="email"
                            type="email"
                            placeholder="john.doe@example.com"
                            value={formData.email}
                            onChange={(e) => handleInputChange("email", e.target.value)}
                            className="h-12"
                            aria-invalid={!!errors.email}
                          />
                          {errors.email && <p className="text-sm text-destructive" role="alert">{errors.email}</p>}
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="phone" className="flex items-center gap-2">
                            <Phone className="w-4 h-4" />
                            {t.bookingPage.form.phone} *
                          </Label>
                          <Input
                            id="phone"
                            type="tel"
                            placeholder="+1 (555) 123-4567"
                            value={formData.phone}
                            onChange={(e) => handleInputChange("phone", e.target.value)}
                            className="h-12"
                            aria-invalid={!!errors.phone}
                          />
                          {errors.phone && <p className="text-sm text-destructive" role="alert">{errors.phone}</p>}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="guests">{t.bookingPage.form.guests.label} *</Label>
                        <Select value={formData.guests} onValueChange={(value) => handleInputChange("guests", value)}>
                          <SelectTrigger id="guests" className="h-12 w-full data-[size=default]:h-12" aria-invalid={!!errors.guests}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                              <SelectItem key={num} value={num.toString()}>
                                {num} {num === 1 ? t.bookingPage.form.guests.singular : t.bookingPage.form.guests.plural}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errors.guests && <p className="text-sm text-destructive" role="alert">{errors.guests}</p>}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="message" className="flex items-center gap-2">
                          <MessageSquare className="w-4 h-4" />
                          {t.bookingPage.form.message.label}
                        </Label>
                        <Textarea
                          id="message"
                          placeholder={t.bookingPage.form.message.placeholder}
                          value={formData.message}
                          onChange={(e) => handleInputChange("message", e.target.value)}
                          className="min-h-32"
                          maxLength={1000}
                          aria-invalid={!!errors.message}
                        />
                          {errors.message && <p className="text-sm text-destructive" role="alert">{errors.message}</p>}
                      </div>
                    </div>

                    {/* Honeypot: hidden from people, bots fill it in */}
                    <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                      <label htmlFor="website">Website</label>
                      <input
                        id="website"
                        name="website"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                      />
                    </div>

                    {submitError && (
                      <p className="text-sm text-destructive text-center" role="alert">{submitError}</p>
                    )}

                    {/* Submit Button */}
                    <Button type="submit" size="lg" className="w-full h-12 text-base" disabled={isSubmitting}>
                      {isSubmitting ? "..." : t.bookingPage.form.submit}
                    </Button>

                    <p className="text-xs text-muted-foreground text-center">
                      {t.bookingPage.form.disclaimer}
                    </p>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Summary & Info */}
            <div className="lg:col-span-1 space-y-6">
              {/* Booking Summary */}
              <Card className="shadow-lg  top-24">
                <CardHeader>
                  <CardTitle>{t.bookingPage.summary.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {selectedService ? (
                    <>
                      <div className="pb-4 border-b border-border">
                        <p className="text-sm text-muted-foreground mb-1">{t.bookingPage.summary.service}</p>
                        <p className="font-bold text-lg">{selectedServiceDetails?.label}</p>
                        <p className="text-sm text-primary">{selectedServiceDetails?.tagline}</p>
                      </div>

                      {date && (
                        <div className="pb-4 border-b border-border">
                          <p className="text-sm text-muted-foreground mb-1">{t.bookingPage.summary.date}</p>
                          <p className="font-medium">{format(date, "PPPP")}</p>
                        </div>
                      )}

                      {selectedTime && (
                        <div className="pb-4 border-b border-border">
                          <p className="text-sm text-muted-foreground mb-1">{t.bookingPage.summary.time}</p>
                          <p className="font-medium">{selectedTime}</p>
                        </div>
                      )}

                      {formData.guests && (
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">{t.bookingPage.summary.guests}</p>
                          <p className="font-medium">{formData.guests} {formData.guests === "1" ? t.bookingPage.form.guests.singular : t.bookingPage.form.guests.plural}</p>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-muted-foreground text-center py-8">
                      {t.bookingPage.summary.notSelected}
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Contact Info */}
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="text-lg">{t.bookingPage.help.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p className="text-muted-foreground">
                    {t.bookingPage.help.text}
                  </p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-primary" />
                      <span>+1 (555) 123-4567</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-primary" />
                      <span>info@horizone.com</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}
