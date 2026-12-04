"use client";

import { useToast } from "@/components/toast";
import { APIUrl, providers } from "@/index";
import { CountryDto } from "@/types/global";
import { useState } from "react";

export function useCountry() {
    const [loading, setLoading] = useState(false);
    const [inputs, setInputs] = useState<CountryDto>({
        code: "",
        name: ""
    })
    const toast = useToast();

    const handleSubmit = async () => {
        try {
            setLoading(true);
            for (const [_, value] of Object.entries(inputs)) {
                if (!value) {
                    return toast.info("Attention", "Veuillez rensigner tous les champs.")
                }
            }
            await providers.API.post(APIUrl, "countries", null, inputs);
            toast.success("Bravo", "Pays enregistré avec succès");
            window.location.reload();
        } catch (error) {
            error instanceof Error ?
                toast.error("Erreur inconnue", error.message)
                : toast.error("Erreur réseau",
                    "Une erreur inconnue est survenue lors de cette opération"
                )
        } finally { setLoading(false) }
    }

    return { inputs, setInputs, loading, handleSubmit }
}