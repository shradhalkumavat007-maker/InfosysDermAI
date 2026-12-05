"""
Shared CNN Model Definition for DermAI Training & Inference.

Ensures 100% architectural parity between `backend/train_cnn.py` and
`backend/app/services/ai_engine.py` + `gradcam.py`.
PyTorch is imported lazily inside factory functions so lightweight FastAPI
installations remain functional when only OpenCV ABCD mode is available.
"""

from typing import List, Optional

SUPPORTED_CNN_ARCHS: List[str] = [
    "resnet50",
    "resnet34",
    "resnet18",
    "efficientnet_b0",
    "densenet121",
    "mobilenet_v3_large",
    "custom_derm_cnn",
]

DEFAULT_CNN_ARCH = "resnet18"


def build_cnn_model(
    arch: str = DEFAULT_CNN_ARCH,
    num_classes: int = 7,
    pretrained: bool = False,
    dropout: float = 0.3,
):
    """
    Instantiates the exact PyTorch CNN backbone used for both training and inference.
    """
    import torch.nn as nn

    arch_key = (arch or DEFAULT_CNN_ARCH).strip().lower()

    if arch_key == "custom_derm_cnn":
        # Standalone pure-PyTorch CNN (no torchvision weights required)
        class CustomDermCNN(nn.Module):
            def __init__(self, n_classes: int):
                super().__init__()
                self.features = nn.Sequential(
                    nn.Conv2d(3, 32, kernel_size=3, padding=1),
                    nn.BatchNorm2d(32),
                    nn.ReLU(inplace=True),
                    nn.MaxPool2d(2),

                    nn.Conv2d(32, 64, kernel_size=3, padding=1),
                    nn.BatchNorm2d(64),
                    nn.ReLU(inplace=True),
                    nn.MaxPool2d(2),

                    nn.Conv2d(64, 128, kernel_size=3, padding=1),
                    nn.BatchNorm2d(128),
                    nn.ReLU(inplace=True),
                    nn.MaxPool2d(2),

                    nn.Conv2d(128, 256, kernel_size=3, padding=1),
                    nn.BatchNorm2d(256),
                    nn.ReLU(inplace=True),
                    nn.MaxPool2d(2),

                    # Final spatial convolutional layer (14x14 feature map for 224x224 input)
                    nn.Conv2d(256, 256, kernel_size=3, padding=1),
                    nn.BatchNorm2d(256),
                    nn.ReLU(inplace=True),
                )
                self.pool = nn.AdaptiveAvgPool2d((1, 1))
                self.classifier = nn.Sequential(
                    nn.Flatten(),
                    nn.Dropout(p=0.3),
                    nn.Linear(256, n_classes),
                )

            def forward(self, x):
                feats = self.features(x)
                pooled = self.pool(feats)
                return self.classifier(pooled)

        return CustomDermCNN(num_classes)

    try:
        from torchvision import models
    except ImportError as exc:
        raise RuntimeError(
            f"Architecture '{arch_key}' requires 'torchvision'. Install PyTorch + TorchVision "
            "from backend/requirements-dl.txt or select 'custom_derm_cnn'."
        ) from exc

    if arch_key == "resnet50":
        weights = models.ResNet50_Weights.DEFAULT if pretrained else None
        model = models.resnet50(weights=weights)
        in_features = model.fc.in_features
        model.fc = nn.Sequential(nn.Dropout(p=dropout), nn.Linear(in_features, num_classes))
        return model

    if arch_key == "resnet34":
        weights = models.ResNet34_Weights.DEFAULT if pretrained else None
        model = models.resnet34(weights=weights)
        in_features = model.fc.in_features
        model.fc = nn.Sequential(nn.Dropout(p=dropout), nn.Linear(in_features, num_classes))
        return model

    if arch_key == "resnet18":
        weights = models.ResNet18_Weights.DEFAULT if pretrained else None
        model = models.resnet18(weights=weights)
        in_features = model.fc.in_features
        model.fc = nn.Sequential(nn.Dropout(p=dropout), nn.Linear(in_features, num_classes))
        return model

    if arch_key == "efficientnet_b0":
        weights = models.EfficientNet_B0_Weights.DEFAULT if pretrained else None
        model = models.efficientnet_b0(weights=weights)
        in_features = model.classifier[1].in_features
        model.classifier = nn.Sequential(
            nn.Dropout(p=dropout, inplace=True),
            nn.Linear(in_features, num_classes),
        )
        return model

    if arch_key == "densenet121":
        weights = models.DenseNet121_Weights.DEFAULT if pretrained else None
        model = models.densenet121(weights=weights)
        in_features = model.classifier.in_features
        model.classifier = nn.Sequential(nn.Dropout(p=dropout), nn.Linear(in_features, num_classes))
        return model

    if arch_key == "mobilenet_v3_large":
        weights = models.MobileNet_V3_Large_Weights.DEFAULT if pretrained else None
        model = models.mobilenet_v3_large(weights=weights)
        in_features = model.classifier[-1].in_features
        model.classifier[-1] = nn.Linear(in_features, num_classes)
        return model

    raise ValueError(
        f"Unsupported CNN architecture '{arch}'. Choose one of: {', '.join(SUPPORTED_CNN_ARCHS)}."
    )


def get_differential_param_groups(model, backbone_lr: float, head_lr: float):
    """
    Splits parameters cleanly into convolutional backbone parameters and final
    classification head parameters so AdamW uses lower LR for pretrained features
    and higher LR for the randomly initialized 6-class head.
    """
    head_params = []
    backbone_params = []
    for name, param in model.named_parameters():
        if not param.requires_grad:
            continue
        if name.startswith("fc.") or name.startswith("classifier."):
            head_params.append(param)
        else:
            backbone_params.append(param)
    return [
        {"params": backbone_params, "lr": backbone_lr},
        {"params": head_params, "lr": head_lr},
    ]
