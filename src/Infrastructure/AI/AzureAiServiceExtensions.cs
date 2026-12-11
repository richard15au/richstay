using Azure.AI.OpenAI;
using Azure.Identity;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using RichStay.Application.Common.Interfaces;

namespace RichStay.Infrastructure.AI;

public static class AzureAiServiceExtensions
{
    public static IServiceCollection AddRichStayAiServices(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddScoped<IKnowledgeSearchService, PostgresKnowledgeSearchService>();
        services.AddScoped<IContentSafetyService, AzureContentSafetyService>();
        services.AddScoped<ConciergeTools>();
        services.AddScoped<IConciergeService, AzureConciergeService>();

        var endpoint = configuration["AzureOpenAI:Endpoint"];
        var deploymentName = configuration["AzureOpenAI:DeploymentName"];

        if (IsConfigured(endpoint) && !string.IsNullOrWhiteSpace(deploymentName))
        {
            services.AddSingleton<IChatClient>(_ => new AzureOpenAIClient(new Uri(endpoint!), new DefaultAzureCredential())
                .GetChatClient(deploymentName)
                .AsIChatClient()
                .AsBuilder()
                .UseFunctionInvocation()
                .Build());
        }

        return services;
    }

    private static bool IsConfigured(string? endpoint) =>
        !string.IsNullOrWhiteSpace(endpoint)
        && !endpoint.Contains('<')
        && !endpoint.Contains("your-", StringComparison.OrdinalIgnoreCase)
        && !endpoint.Contains("placeholder", StringComparison.OrdinalIgnoreCase);
}
