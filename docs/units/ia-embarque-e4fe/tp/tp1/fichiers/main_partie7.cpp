/* main.cpp (TP1 E4FE, partie 7) : boucle sur les fleurs + nombre de bonnes reponses */
#include <string.h>
#include "board_init.h"
#include "demo_config.h"
#include "demo_info.h"
#include "fsl_debug_console.h"
#include "image.h"
#include "image_utils.h"
#include "model.h"
#include "output_postproc.h"
#include "get_top_n.h"     /* MODEL_GetTopN, result_t */
#include "labels.h"        /* labels[] : les 5 fleurs */
#include "timer.h"
#include "images_data.h"   /* NB_IMAGES, images[], noms_images[] (img2c_multi.py) */

int main(void)
{
    BOARD_Init();
    TIMER_Init();

    DEMO_PrintInfo();

    if (MODEL_Init() != kStatus_Success)
    {
        PRINTF("Failed initializing model" EOL);
        for (;;) {}
    }

    tensor_dims_t inputDims;
    tensor_type_t inputType;
    uint8_t* inputData = MODEL_GetInputTensorData(&inputDims, &inputType);

    tensor_dims_t outputDims;
    tensor_type_t outputType;
    uint8_t* outputData = MODEL_GetOutputTensorData(&outputDims, &outputType);

    int tempsTotal = 0;   /* somme des temps d'inference, en microsecondes */
    int bonnes = 0;       /* nombre d'images bien classees */

    for (int i = 0; i < NB_IMAGES; i++)
    {
        PRINTF(EOL "Image %d/%d : %s" EOL, i + 1, NB_IMAGES, noms_images[i]);

        IMAGE_Decode(images[i], inputData, inputDims.data[2], inputDims.data[1], inputDims.data[3]);
        MODEL_ConvertInput(inputData, &inputDims, inputType);

        int debut = TIMER_GetTimeInUS();
        MODEL_RunInference();
        int duree = TIMER_GetTimeInUS() - debut;
        tempsTotal += duree;

        MODEL_ProcessOutput(outputData, &outputDims, outputType, duree);

        /* La bonne reponse est dans le nom du fichier : "rose_2" -> "rose" */
        result_t meilleur;
        MODEL_GetTopN(outputData, outputDims.data[outputDims.size - 1], outputType,
                      1, 0.0f, &meilleur);
        const char* classe = labels[meilleur.index];
        if (strncmp(noms_images[i], classe, strlen(classe)) == 0)
        {
            bonnes++;
            PRINTF("     -> correct" EOL);
        }
        else
        {
            PRINTF("     -> ERREUR (trouve : %s)" EOL, classe);
        }
    }

    PRINTF(EOL "========================================" EOL);
    PRINTF("Modele : %s" EOL, MODEL_GetModelName());
    PRINTF("Bonnes reponses : %d / %d" EOL, bonnes, NB_IMAGES);
    PRINTF("Temps moyen d'inference : %d us" EOL, tempsTotal / NB_IMAGES);
    PRINTF("========================================" EOL);

    for (;;) {}   /* fin : appuyer sur RESET pour relancer */
}
