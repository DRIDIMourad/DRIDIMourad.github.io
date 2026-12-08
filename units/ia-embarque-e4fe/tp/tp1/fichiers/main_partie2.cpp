/* main.cpp (TP1 E4FE, partie 2) : classe toutes les images de images_data.h */
#include "board_init.h"
#include "demo_config.h"
#include "demo_info.h"
#include "fsl_debug_console.h"
#include "image.h"
#include "image_utils.h"
#include "model.h"
#include "output_postproc.h"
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

    /* La boucle : une inference par image */
    for (int i = 0; i < NB_IMAGES; i++)
    {
        PRINTF(EOL "Image %d/%d : %s" EOL, i + 1, NB_IMAGES, noms_images[i]);

        /* 1. copier l'image i dans le tenseur d'entree (pixels 0..255 -> int8) */
        IMAGE_Decode(images[i], inputData, inputDims.data[2], inputDims.data[1], inputDims.data[3]);
        MODEL_ConvertInput(inputData, &inputDims, inputType);

        /* 2. lancer l'inference et la chronometrer */
        int debut = TIMER_GetTimeInUS();
        MODEL_RunInference();
        int duree = TIMER_GetTimeInUS() - debut;
        tempsTotal += duree;

        /* 3. afficher la classe trouvee, son score et le temps */
        MODEL_ProcessOutput(outputData, &outputDims, outputType, duree);
    }

    PRINTF(EOL "========================================" EOL);
    PRINTF("%d images classees, temps moyen : %d us" EOL, NB_IMAGES, tempsTotal / NB_IMAGES);
    PRINTF("========================================" EOL);

    for (;;) {}   /* fin : appuyer sur RESET pour relancer */
}
