import { icon } from "@fortawesome/fontawesome-svg-core";
import {
    faUsers,
    faPlusCircle,
    faBuilding,
    faMoneyBillWave,
    faMapMarkedAlt,
    faMapPin, faFileContract, faSuitcaseRolling, faIdBadge,
    faMoneyCheckAlt,
    faContactCard,
    faBuildingUser,
    faMap,
    faMapLocation,
    faMapLocationDot,
    faFileSignature,
    faUser,
    faFolder,
    faGlobe
} from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { title } from "process";

export const formElements = [
    {
        addOrUpdateUser: {
            navigationLinks: [
                {
                    title: "Liste des collaborateurs",
                    href: "/dashboard/RH/users",
                    icon: faUsers
                },
                {
                    title: "Ajouter un poste",
                    href: "/dashboard/ADMIN/post/new",
                    icon: faPlusCircle
                },
                {
                    title: "Ajouter une entreprise",
                    href: "/dashboard/OTHERS/enterprise/new",
                    icon: faBuildingUser
                },
                {
                    title: "Ajouter un département",
                    href: "/dashboard/ADMIN/department/new",
                    icon: faBuilding
                },
                {
                    title: "Ajouter un salaire",
                    href: "/dashboard/COMPTA/salary/new",
                    icon: faMoneyBillWave
                },
                {
                    title: "Ajouter un type de contrat",
                    href: "/dashboard/ADMIN/contract-type/new",
                    icon: faFileContract
                },
                {
                    title: "Ajouter un contrat",
                    href: "/dashboard/ADMIN/contract/new",
                    icon: faFileSignature
                },
                {
                    title: "Ajouter un arrondissement",
                    href: "/dashboard/LOCALITY/district/new",
                    icon: faMapMarkedAlt
                },
                {
                    title: "Ajouter un quartier",
                    href: "/dashboard/LOCALITY/quarter/new",
                    icon: faMapPin
                },
                {
                    title: "Ajouter une ville",
                    href: "/dashboard/LOCALITY/city/new",
                    icon: faMapLocation
                }

            ],

            navigateLinks: [
                {
                    title: "Liste des contrats",
                    href: "/dashboard/ADMIN/listContrat",
                    icon: faFileContract
                },
            ],

            addUserTitleForm: "Formulaire d'enregistrement d'un collaborateur",
            updateUserTitleForm: "Formulaire de modification d'un utilisateur",

            inputs: [
                // ---- Inputs classiques ----
                {
                    label: "Statut du collaborateur",
                    placeholder: "Sélectionnez un statut...",
                    requireField: true,
                    type: "text",
                    selectedInput: true,
                    alias: "status"
                },
                {
                    label: "Image de profil du collaborateur",
                    placeholder: "Sélectionnez une image...",
                    requireField: false,
                    type: "file",
                    selectedInput: false,
                    alias: "photo"
                },
                {
                    label: "Rôle du collaborateur",
                    placeholder: "Sélectionnez un rôle",
                    requireField: true,
                    type: "text",
                    selectedInput: true,
                    dynamicOptions: {
                        status: false
                    },
                    alias: "role"
                },
                {
                    label: "Service à superviser",
                    placeholder: "Sélectionnez un service...",
                    requireField: false,
                    type: "text",
                    selectedInput: true,
                    dynamicOptions: {
                        status: false
                    },
                    alias: "adminService"
                },
                {
                    label: "Noms",
                    placeholder: "Saisissez un nom...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    alias: "firstname"
                },
                {
                    label: "Prénoms",
                    placeholder: "Saisissez un prénom...",
                    requireField: false,
                    type: "text",
                    selectedInput: false,
                    alias: "lastname"
                },
                {
                    label: "Date de naissance",
                    placeholder: "Sélectionnez une date...",
                    requireField: false,
                    type: "date",
                    selectedInput: false,
                    alias: "birthDate"
                },
                {
                    label: "Genre",
                    placeholder: "Sélectionnez un genre...",
                    requireField: true,
                    type: "text",
                    selectedInput: true,
                    dynamicOptions: {
                        status: false,
                    },
                    alias: "gender"
                },
                {
                    label: "Email",
                    placeholder: "Saisissez un email...",
                    requireField: true,
                    type: "email",
                    selectedInput: false,
                    alias: "email"
                },
                {
                    label: "Mot de passe",
                    placeholder: "Saisissez un mot de passe...",
                    requireField: true,
                    type: "password",
                    selectedInput: false,
                    alias: "password"
                },
                {
                    label: "Téléphone",
                    placeholder: "Saisissez un numéro...",
                    requireField: true,
                    type: "tel",
                    selectedInput: false,
                    alias: "phone"
                },
                {
                    label: "Etat civil",
                    placeholder: "Choisissez un état",
                    requireField: false,
                    type: "text",
                    selectedInput: true,
                    alias: "marialStatus"
                },

                // ---- Select Inputs ----
                {
                    label: "Entreprise",
                    placeholder: "Sélectionnez une entreprise...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "EnterpriseId"
                },
                {
                    label: "Département",
                    placeholder: "Sélectionnez un département...",
                    requireField: false,
                    type: "number",
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "DepartmentPostId"
                },
                {
                    label: "Poste",
                    placeholder: "Sélectionnez un poste...",
                    requireField: false,
                    type: "number",
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "PostId"
                },
                {
                    label: "Salaire",
                    placeholder: "Sélectionnez un salaire...",
                    requireField: false,
                    type: "number",
                    selectedInput: true,
                    alias: "SalaryId",
                    dynamicOptions: {
                        status: true
                    },
                },
                // {
                //     label: "Planning",
                //     placeholder: "Sélectionnez un planning...",
                //     requireField: false,
                //     type: "number",
                //     selectedInput: true,
                //     dynamicOptions: {
                //         status: true
                //     },
                //     alias: "PlanningId"
                // },
                {
                    label: "Type de contrat",
                    placeholder: "Sélectionnez un type de contrat...",
                    requireField: false,
                    type: "number",
                    selectedInput: true,
                    dynamicOptions: {
                        status: true,
                    },
                    alias: "ContractTypeId"
                },
                {
                    label: "Durée du contrat",
                    placeholder: "Sélectionnez un contrat...",
                    requireField: false,
                    type: "number",
                    selectedInput: true,
                    dynamicOptions: {
                        status: true,
                    },
                    alias: "ContractId"
                },

                {
                    label: "Pays",
                    placeholder: "Sélectionnez un pays...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    alias: "CountryId",
                    dynamicOptions: {
                        status: true
                    },
                },
                {
                    label: "Ville",
                    placeholder: "Sélectionnez une ville...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    alias: "CityId",
                    dynamicOptions: {
                        status: true
                    },
                },
                {
                    label: "Arrondissement",
                    placeholder: "Sélectionnez un arrondissement...",
                    requireField: false,
                    type: "number",
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "DistrictId"
                },
                {
                    label: "Quartier",
                    placeholder: "Sélectionnez un quartier...",
                    requireField: false,
                    type: "number",
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "QuarterId"
                },
                {
                    label: "Nombre de jour de travail / mois",
                    placeholder: "Saisissezle nombre de jour",
                    requireField: true,
                    type: "number",
                    selectedInput: false,
                    // dynamicOptions: {
                    //     status: true
                    // },
                    alias: "working_days_count"
                },
            ],
        },

        addOrUpdateEnterprise: {
            navigationLinks: [
                {
                    title: "Liste des entreprises",
                    href: "/dashboard/OTHERS/enterprise/list",
                    icon: faUsers
                },
                {
                    title: "Ajouter un ville",
                    href: "/dashboard/LOCALITY/city/new",
                    icon: faPlusCircle
                },
                {
                    title: "Ajouter un pays",
                    href: "/dashboard/LOCALITY/country/new",
                    icon: faBuilding
                },
            ],

            navigateLinks: [
                {
                    title: "Liste des contrats",
                    href: "/dashboard/ADMIN/listContrat",
                    icon: faFileContract
                },
            ],

            addEnterpriseTitleForm: "Formulaire d'enregistrement d'une entreprise",
            updateEnterpriseTitleForm: "Formulaire de modification d'une entreprise",

            inputs: [
                // ---- Inputs classiques ----
                {
                    label: "Nom de l'entreprise",
                    placeholder: "Saisissez le nom...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    alias: "name"
                },
                {
                    label: "Description de l'entreprise",
                    placeholder: "Saisissez une description",
                    requireField: true,
                    textarea: true,
                    type: "text",
                    selectedInput: false,
                    alias: "description"
                },
                {
                    label: "Domaine d'activité",
                    placeholder: "Saisissez un domaine...",
                    textarea: true,
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    alias: "activityDomain"
                },
                {
                    label: "Téléphone",
                    placeholder: "Saisissez un numéro de téléphone",
                    requireField: true,
                    type: "tel",
                    selectedInput: false,
                    alias: "phone"
                },
                {
                    label: "email",
                    placeholder: "Saisissez un email...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    alias: "email"
                },
                {
                    label: "Adresse",
                    placeholder: "Saisissez une adresse...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    alias: "address"
                },
                {
                    label: "Site web",
                    placeholder: "Saisissez un lien...",
                    requireField: false,
                    type: "text",
                    selectedInput: false,
                    alias: "website"
                },
                {
                    label: "Latitude",
                    placeholder: "Entrez la latitude...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    alias: "latitude"
                },
                {
                    label: "Longitude",
                    placeholder: "Entrez la longitude...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    alias: "longitude"
                },
                {
                    label: "Forme juridique",
                    placeholder: "Sélectionnez une forme légale",
                    requireField: true,
                    type: "text",
                    selectedInput: true,
                    alias: "legalForm",
                    dynamicOptions: {
                        status: false
                    }
                },
                {
                    label: "RCCM",
                    placeholder: "Entrez le RCCM...",
                    requireField: false,
                    type: "text",
                    selectedInput: false,
                    alias: "rccm",
                    dynamicOptions: {
                        status: false
                    }
                },
                {
                    label: "NIU",
                    placeholder: "Entrez le NIU...",
                    requireField: false,
                    type: "text",
                    selectedInput: false,
                    alias: "nui",
                    dynamicOptions: {
                        status: false
                    }
                },
                {
                    label: "Entreprise principale",
                    placeholder: "Sélectionner l'entreprise principale",
                    requireField: false,
                    type: "number",
                    selectedInput: true,
                    alias: "MainEnterpriseId",
                    dynamicOptions: {
                        status: true
                    }
                },
                {
                    label: "Type d'abonnement",
                    placeholder: "Sélectionner le type d'abonnement",
                    requireField: false,
                    type: "text",
                    selectedInput: true,
                    alias: "SubscriptionTypeId",
                    dynamicOptions: {
                        status: true
                    }
                },
                {
                    label: "Mode de paiement",
                    placeholder: "Sélectionner un mode de paiement",
                    requireField: false,
                    type: "text",
                    selectedInput: true,
                    alias: "paymentMode",
                    dynamicOptions: {
                        status: false
                    }
                },
                {
                    label: "Méthode de paiement",
                    placeholder: "Sélectionner une méthode de paiement",
                    requireField: false,
                    type: "text",
                    selectedInput: true,
                    alias: "paymentMethod",
                    dynamicOptions: {
                        status: false
                    }
                },
                {
                    label: "Fréquence de paiement",
                    placeholder: "Sélectionner une une fréquence de paiement",
                    requireField: false,
                    type: "text",
                    selectedInput: true,
                    alias: "paymentFrequency",
                    dynamicOptions: {
                        status: false
                    }
                },
                
                {
                    label: "Status d'abonnement",
                    placeholder: "Sélectionner le status...",
                    requireField: true,
                    type: "text",
                    selectedInput: true,
                    alias: "subscriptionStatus",
                    dynamicOptions: {
                        status: false
                    }
                },
                {
                    label: "Fréquence de paiement",
                    placeholder: "Sélectionner une option...",
                    requireField: true,
                    type: "text",
                    selectedInput: true,
                    alias: "paymentFrequency",
                    dynamicOptions: {
                        status: false
                    }
                },
                {
                    label: "Date d'expiration d'abonnement",
                    placeholder: "Renseignez une date",
                    requireField: false,
                    type: "date",
                    selectedInput: false,
                    alias: "subscriptionExpiresAt",
                },
                {
                    label: "Temps sur retard toléré",
                    placeholder: "Entrez une valeur ex:15",
                    requireField: false,
                    type: "text",
                    selectedInput: false,
                    alias: "toleranceTime",
                },
                {
                    label: "Temps sur retard maximal toléré",
                    placeholder: "Entrez une valeur ex:15",
                    requireField: false,
                    type: "text",
                    selectedInput: false,
                    alias: "maxToleranceTime",
                },
                {
                    label: "Pourcentage de déduction sur retard",
                    placeholder: "Entrez une valeur ex:15",
                    requireField: false,
                    type: "text",
                    selectedInput: false,
                    alias: "pourcentageOfHourlyDeduction",
                },
                {
                    label: "Pourcentage de déduction maximal sur retard",
                    placeholder: "Entrez une valeur ex:15",
                    requireField: false,
                    type: "text",
                    selectedInput: false,
                    alias: "maxPourcentageOfHourlyDeduction",
                },
                {
                    label: "Pays",
                    placeholder: "Sélectionnez un pays...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    alias: "CountryId",
                    dynamicOptions: {
                        status: true
                    },
                },

                {
                    label: "Ville",
                    placeholder: "Sélectionnez une ville...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    alias: "CityId",
                    dynamicOptions: {
                        status: true
                    },
                },
                {
                    label: "Logo de l'entreprise",
                    placeholder: "Sélectionnez un logo.",
                    requireField: true,
                    type: "file",
                    selectedInput: false,
                    alias: "logo"
                },
            ],
        },
        //Formulaire du type de contrat
        addTypeContratUser: {
            navigationsLinks: [
                {
                    title: "Ajouter un type de contrat",
                    href: "/dashboard/ADMIN/addTypeContrat"

                },

                {
                    title: "Liste des types de contrats",
                    href: "/dashboard/ADMIN/listTypeContrat",
                    icon: faFileContract
                }
            ],

            titleTypeContract: "Formulaire de création d'un type de contract",


            inputs: [
                {
                    label: "Titre du contrat",
                    placeholder: "Saisissez un titre",
                    requireField: true,
                    textarea: false,
                    type: "text",
                    selectedInput: false,
                    alias: "title"
                },

                {
                    label: "Description",
                    placeholder: "Saisissez la description",
                    requireField: true,
                    type: "text",
                    textarea: true,
                    selectedInput: false,
                    alias: "description"
                },

                {
                    label: "Entreprise",
                    placeholder: "Sélectionnez une entreprise",
                    requireField: true,
                    textarea: false,
                    type: "number",
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "EnterpriseId"
                }

            ],


        },

        //Formulaire du contrat
        addOrEditContract: {
            navigationsLinks: [

                // {
                //     title: "Ajouter un contrat",
                //     href: "/dashboard/ADMIN/addContrat",
                //     icon: faFileContract
                // },

                {
                    title: "Liste des contrats",
                    href: "/dashboard/ADMIN/contract/list",
                    icon: faFileContract
                }

            ],

            tilteContract: "Formulaire de création de contrat",
            titleFormContract: "Ajouter un contrat",

            inputs: [
                {
                    label: "Titre du contrat",
                    placeholder: "Saisissez le nom du contrat ",
                    texarea: false,
                    requireField: false,
                    type: "text",
                    selectedInput: false,
                    alias: "ContractType"

                },
                {
                    label: "Entreprise",
                    placeholder: "Sélectionnez une entreprise",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "EnterpriseId"

                },
                {
                    label: "Type de contrat",
                    placeholder: "Sélectionnez un type de contrat...",
                    requireField: true,
                    type: "number",
                    textarea: false,
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "ContractTypeId"

                },
                {
                    label: "Date de début",
                    placeholder: "Sélectionnez la date de début",
                    textarea: false,
                    requireField: true,
                    type: "date",
                    selectedInput: false,
                    alias: "startDate"

                },
                {
                    label: "Date de fin",
                    placeholder: "Sélectionnez la date de fin",
                    requireField: true,
                    type: "date",
                    selectedInput: false,
                    textarea: false,
                    alias: "endDate"

                },
                {
                    label: "Durée",
                    placeholder: "Entrez la durée ex:3 mois...",
                    textarea: false,
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    alias: "delay"
                },
            ],
        },

        //Formulaire département
        addOrEditDepartment: {

            navigationLinks: [
                {
                    title: "Liste de départements",
                    href: "/dashboard/ADMIN/department/list",
                    icon: faBuilding
                },
            ],

            addDepartmentTitleForm: "Formulaire d'enregistrement d'un département",
            updateDepartmentTitleForm: "Formulaire de modification d'un département",
            addDepartmentTitle: "Formulaire d'ajout d'un département",
            inputs: [
                {
                    label: "Nom",
                    placeholder: "Saisissez un nom",
                    requireField: true,
                    type: "text",
                    textarea: false,
                    selectedInput: false,
                    alias: "name"

                },
                {
                    label: "Entreprise",
                    placeholder: "Séléctionnez une entreprise",
                    requireField: true,
                    type: "number",
                    textarea: false,
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "EnterpriseId"

                },
                {
                    label: "Description",
                    placeholder: "Saisissez une description",
                    requireField: false,
                    type: "text",
                    textarea: true,
                    selectedInput: false,
                    alias: "description"

                },

            ],
        },

        addOrUpdateSalary: {
            navigationLinks: [
                {
                    title: "Liste des salaires",
                    href: "/dashboard/COMPTA/salary/list",
                    icon: faMoneyCheckAlt
                },
                {
                    title: "Ajouter un poste",
                    href: "/dashboard/ADMIN/post/new",
                    icon: faContactCard
                },
                {
                    title: "Bulletin de paie",
                    href: "/dashboard/COMPTA/salary/details",
                    icon: faMoneyCheckAlt
                },
            ],

            addSalaryTitleForm: "Ajouter un salaire",
            updateUserTitleForm: "Formulaire de modification d'un salaire",

            titleForm: "Formulaire d'ajout d'un salaire",

            inputs: [
                // ---- Inputs classiques ----
                {
                    label: "Salaire brute",
                    placeholder: "Entrez un montant ex:100000...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    alias: "grossSalary"
                },
                // {
                //     label: "Salaire journalier",
                //     placeholder: "Entrez un montant ex:100000...",
                //     requireField: true,
                //     type: "text",
                //     selectedInput: false,
                //     alias: "dailySalary"
                // },
                // ---- Select Inputs ----
                {
                    label: "Entreprise",
                    placeholder: "Sélectionnez une entreprise...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "EnterpriseId"
                },
                {
                    label: "Poste",
                    placeholder: "Sélectionnez un poste...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "PostId"
                },
            ],
        },

        addOrEditPost: {
            navigationLinks: [
                {
                    title: "Liste des Postes",
                    href: "/dashboard/ADMIN/post/list",
                    icon: faIdBadge
                },
                {
                    title: "Ajouter une entreprise",
                    href: "/dashboard/OTHERS/enterprise/new",
                    icon: faBuilding
                },
                {
                    title: "Ajouter un département",
                    href: "/dashboard/ADMIN/department/new",
                    icon: faSuitcaseRolling
                }
            ],

            addPostTitlePage: "Ajouter un un poste",
            updatePostTitlePage: "Modifier un poste",

            titleForm: "Formulaire d'ajout d'un poste",

            inputs: [
                // ---- Inputs classiques ----
                {
                    label: "Titre",
                    placeholder: "Entrez un titre...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    textarea: false,
                    alias: "title"
                },

                // ---- Select Inputs ----
                {

                    label: "Entreprise",
                    placeholder: "Sélectionnez une entreprise...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    textarea: false,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "EnterpriseId"
                },
                {
                    index: 1,
                    label: "Département d'entreprise",
                    placeholder: "Sélectionnez un département",
                    requireField: true,
                    type: "number",
                    textarea: false,
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "DepartmentPostId"
                },
                {
                    label: "Description",
                    placeholder: "Veuillez saisir une description",
                    requireField: true,
                    textarea: true,
                    type: "text",
                    selectedInput: false,
                    alias: "description"
                },
            ],
        },

        addOrEditLeave: {
            navigationLinks: [
                {
                    title: "Liste des congés",
                    href: "/dashboard/RH/leave/list",
                    icon: faIdBadge
                },
                {
                    title: "Ajouter un type de congé",
                    href: "/dashboard/RH/leave-type/new",
                    icon: faFolder
                },
                {
                    title: "Ajouter un employé",
                    href: "/dashboard/RH/user/new",
                    icon: faUser
                },
            ],

            addPostTitlePage: "Ajouter un congé",
            updatePostTitlePage: "Modifier un congé",

            titleForm: "Formulaire d'ajout d'un congé",

            inputs: [
                // ---- Inputs classiques ----
                {

                    label: "Type de congé",
                    placeholder: "Sélectionnez un type de congé",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    textarea: false,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "LeaveTypeId"
                },

                // ---- Select Inputs ----
                {

                    label: "collaborateurs",
                    placeholder: "Sélectionnez un collaborateur",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    textarea: false,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "UserId"
                },

                {
                    label: "Date de début",
                    placeholder: "Veuillez saisir une date",
                    requireField: true,
                    textarea: false,
                    type: "date",
                    selectedInput: false,
                    alias: "startDate"
                },
                {
                    label: "Date de fin",
                    placeholder: "Veuillez saisir une date",
                    requireField: true,
                    textarea: false,
                    type: "date",
                    selectedInput: false,
                    alias: "endDate"
                },
            ],
        },

        addOrEditLeaveType: {
            navigationLinks: [
                {
                    title: "Liste des types de congé",
                    href: "/dashboard/RH/leave-type/list",
                    icon: faIdBadge
                },
                {
                    title: "Ajouter une entreprise",
                    href: "/dashboard/OTHERS/enterprise/new",
                    icon: faFolder
                },
            ],

            addLeaveTypeTitlePage: "Ajouter un type de congé",
            updateLeaveTypePostTitlePage: "Modifier un type de congé",

            titleForm: "Formulaire d'ajout d'un type de congé",

            inputs: [
                {

                    label: "Entreprises",
                    placeholder: "Sélectionnez une entreprise",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    textarea: false,
                    dynamicOptions: {
                        status: true
                    },
                    alias:"EnterpriseId"
                },

                // ---- Select Inputs ----
                
                {
                    label: "titre",
                    placeholder: "Veuillez saisir un titre",
                    requireField: true,
                    textarea: false,
                    type: "text",
                    selectedInput: false,
                    alias: "title"
                },
                {
                    label: "Description",
                    placeholder: "Veuillez saisir une description",
                    requireField: true,
                    textarea: false,
                    type: "text",
                    selectedInput: false,
                    alias: "description"
                },
            ],
        },

        addQuarter: {

            titleForm: "Formulaire d'enregistrement d'un quartier",
            updateTitleForm: "Formulaire de modification d'un quartier",
            navigationLinks: [
                {
                    title: "Ajouter un arrondissement",
                    href: "/dashboard/LOCALITY/district/new",
                    icon: faMap
                },
                {
                    title: "Ajouter une ville",
                    href: "/dashboard/LOCALITY/city/new",
                    icon: faMapLocationDot
                },
            ],
            inputs: [
                // ---- Inputs classiques ----
                {
                    label: "Nom",
                    placeholder: "Entrez un nom...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    textarea: false,
                    alias: "name"
                },

                // ---- Select Inputs ----
                {

                    label: "pays",
                    placeholder: "Sélectionnez un pays...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    textarea: false,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "CountryId"
                },
                {
                    label: "Villes",
                    placeholder: "Sélectionnez une ville",
                    requireField: true,
                    type: "number",
                    textarea: false,
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "CityId"
                },
                {
                    label: "Arrondissements",
                    placeholder: "Sélectionnez un arrondissement",
                    requireField: true,
                    type: "number",
                    textarea: false,
                    selectedInput: true,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "DistrictId"
                },

            ],
        },

        addDistrict: {
            navigationLinks: [
                {
                    title: "Ajouter un pays",
                    href: "/dashboard/LOCALITY/country/new",
                    icon: faMap
                },
                {
                    title: "Ajouter une ville",
                    href: "/dashboard/LOCALITY/city/new",
                    icon: faMapLocation
                },
            ],
            titleForm: "Formulaire d'enregistrement d'un arrondissement",
            updateTitleForm: "Formulaire de modification d'un arrondissement",
            inputs: [
                // ---- Inputs classiques ----
                {
                    label: "Nom de l'arrondissement",
                    placeholder: "Entrez un nom...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    textarea: false,
                    alias: "name"
                },

                // ---- Select Inputs ----
                {

                    label: "pays",
                    placeholder: "Sélectionnez un pays...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    textarea: false,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "CountryId"
                },
                {

                    label: "Villes",
                    placeholder: "Sélectionnez une ville...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    textarea: false,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "CityId"
                },
            ],
        },

        addCity: {

            titleForm: "Formulaire d'enregistrement d'une ville",
            updateTitleForm: "Formulaire de modification d'une ville",

            inputs: [
                // ---- Inputs classiques ----
                {
                    label: "Nom de la ville",
                    placeholder: "Entrez un nom...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    textarea: false,
                    alias: "name"
                },

                // ---- Select Inputs ----
                {

                    label: "pays",
                    placeholder: "Sélectionnez un pays...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    textarea: false,
                    dynamicOptions: {
                        status: true
                    },
                    alias: "CountryId"
                },
            ],
        },

        addCountry: {

            titleForm: "Formulaire d'enregistrement d'un pays",
            updateTitleForm: "Formulaire de modification d'un pays",

            navigationLinks: [
                {
                    title: "Ajouter une ville",
                    href: "/dashboard/LOCALITY/city/new",
                    icon: faMapLocation
                },
                {
                    title: "Ajouter un arrondissement",
                    href: "/dashboard/LOCALITY/district/new",
                    icon: faMapMarkedAlt
                },
                {
                    title: "Ajouter un quartier",
                    href: "/dashboard/LOCALITY/quarter/new",
                    icon: faMapPin
                },
            ],

            inputs: [
                // ---- Inputs classiques ----
                {
                    label: "Nom du pays",
                    placeholder: "Entrez un nom...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    textarea: false,
                    alias: "name"
                },
                {
                    label: "Code du pays",
                    placeholder: "Entrez le code...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    textarea: false,
                    alias: "code"
                },
            ],
        },

        addPlanning: {
            titleForm: "Formulaire d'enregistrement d'un planning horaire",
            inputs: [
                // ---- Inputs classiques ----
                {
                    label: "Heure de début",
                    placeholder: "Saisissez l'heure...",
                    requireField: true,
                    type: "time",
                    selectedInput: false,
                    textarea: false,
                    alias: "startTime"
                },
                {
                    label: "Heure de pause",
                    placeholder: "Saisissez l'heure...",
                    requireField: false,
                    type: "time",
                    selectedInput: false,
                    textarea: false,
                    alias: "breakingStartTime"
                },
                {
                    label: "Heure de reprise",
                    placeholder: "Saisissez l'heure...",
                    requireField: false,
                    type: "time",
                    selectedInput: false,
                    textarea: false,
                    alias: "resumeEndTime"
                },

                {
                    label: "Heure de départ",
                    placeholder: "Saisissez l'heure...",
                    requireField: true,
                    type: "time",
                    selectedInput: false,
                    textarea: false,
                    alias: "endTime"
                },

                {
                    label: "Description",
                    placeholder: "Saisissez une description...",
                    requireField: true,
                    type: "",
                    selectedInput: false,
                    textarea: true,
                    alias: "description"
                },
                {
                    label: "Entreprises",
                    placeholder: "Sélectionner une entreprise...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    textarea: false,
                    alias: "EnterpriseId",
                    dynamicOptions: {
                        status: true
                    }
                },

                // ---- Select Inputs ----
                // {

                //     label: "pays",
                //     placeholder: "Sélectionnez un pays...",
                //     requireField: true,
                //     type: "number",
                //     selectedInput: true,
                //     textarea: false,
                //     dynamicOptions: {
                //         status: true
                //     },
                //     alias: "CountriesTypeId"
                // },
            ],
        },
        addAppointment: {
            titleForm: "Formulaire d'enregistrement d'un rendez-vous",
            inputs: [
                {
                    label: "Nom complet du visiteur",
                    placeholder: "Ex: Jean Dupont",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    textarea: false,
                    alias: "fullName"
                },
                {
                    label: "Numéro de téléphone",
                    placeholder: "Ex: 06xxxxxxx",
                    requireField: true,
                    type: "tel",
                    selectedInput: false,
                    textarea: false,
                    alias: "phone"
                },
                {
                    label: "Adresse Email",
                    placeholder: "Ex: email@gmail.com",
                    requireField: false,
                    type: "email",
                    selectedInput: false,
                    textarea: false,
                    alias: "email"
                },
                {
                    label: "Personne à visiter (Collaborateur)",
                    placeholder: "Sélectionner un collaborateur...",
                    requireField: true,
                    type: "number",
                    selectedInput: true,
                    textarea: false,
                    alias: "UserId",
                    dynamicOptions: {
                        status: true
                    }
                },
                {
                    label: "Date du rendez-vous",
                    placeholder: "Sélectionner la date...",
                    requireField: true,
                    type: "date",
                    selectedInput: false,
                    textarea: false,
                    alias: "date"
                },
                {
                    label: "Heure du rendez-vous",
                    placeholder: "HH:MM",
                    requireField: false,
                    type: "time",
                    selectedInput: false,
                    textarea: false,
                    alias: "time"
                },
                {
                    label: "Motif de la visite",
                    placeholder: "Saisissez la raison du rendez-vous...",
                    requireField: true,
                    type: "text",
                    selectedInput: false,
                    textarea: true,
                    alias: "reason"
                },
            ]
        }
    }
];
